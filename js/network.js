/**
 * Royal Vault Poker - PeerJS WebRTC Multiplayer Room Engine
 * Provides serverless, peer-to-peer room hosting & joining with 6-digit codes.
 * Host acts as the authoritative dealer ensuring cryptographic card secrecy & state sync.
 */

class NetworkEngine {
  constructor() {
    this.peer = null;
    this.connections = new Map(); // peerId -> DataConnection (Host mode)
    this.hostConnection = null;   // DataConnection (Client mode)
    this.isHost = false;
    this.roomCode = null;
    this.peerId = null;
    this.localPlayer = null;
    this.onMessageCallback = null;
    this.onPlayerJoinedCallback = null;
    this.onPlayerLeftCallback = null;
    this.onConnectedCallback = null;
    this.onErrorCallback = null;
  }

  /**
   * Generates a 6-digit room code formatted as RV-XXXXXX
   */
  static generateRoomCode() {
    const chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
    let code = 'RV-';
    for (let i = 0; i < 6; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  }

  /**
   * Translates room code to unique PeerJS ID
   */
  static codeToPeerId(code) {
    const clean = code.toUpperCase().trim().replace(/[^A-Z0-9]/g, '');
    return `rv-poker-${clean.toLowerCase()}`;
  }

  /**
   * Initializes host room with a 6-digit room code
   */
  createRoom(roomCode, localPlayer, callbacks = {}) {
    this.isHost = true;
    this.roomCode = roomCode || NetworkEngine.generateRoomCode();
    this.localPlayer = localPlayer;
    this.registerCallbacks(callbacks);

    const targetPeerId = NetworkEngine.codeToPeerId(this.roomCode);

    return new Promise((resolve, reject) => {
      try {
        // Initialize PeerJS
        if (typeof Peer === 'undefined') {
          reject(new Error('PeerJS library is not loaded.'));
          return;
        }

        this.peer = new Peer(targetPeerId, {
          debug: 1,
          config: {
            iceServers: [
              { urls: 'stun:stun.l.google.com:19302' },
              { urls: 'stun:global.stun.twilio.com:3478' }
            ]
          }
        });

        this.peer.on('open', (id) => {
          this.peerId = id;
          resolve({ roomCode: this.roomCode, peerId: id });
        });

        this.peer.on('connection', (conn) => {
          this.handleIncomingConnection(conn);
        });

        this.peer.on('error', (err) => {
          console.error('PeerJS Host Error:', err);
          if (this.onErrorCallback) this.onErrorCallback(err);
          // If ID already taken, retry with new code
          if (err.type === 'unavailable-id') {
            this.peer.destroy();
            const newCode = NetworkEngine.generateRoomCode();
            this.createRoom(newCode, localPlayer, callbacks).then(resolve).catch(reject);
          } else {
            reject(err);
          }
        });
      } catch (e) {
        reject(e);
      }
    });
  }

  /**
   * Joins an existing room using a 6-digit code
   */
  joinRoom(roomCode, localPlayer, callbacks = {}) {
    this.isHost = false;
    this.roomCode = roomCode.toUpperCase().trim();
    this.localPlayer = localPlayer;
    this.registerCallbacks(callbacks);

    const hostPeerId = NetworkEngine.codeToPeerId(this.roomCode);

    return new Promise((resolve, reject) => {
      try {
        if (typeof Peer === 'undefined') {
          reject(new Error('PeerJS library is not loaded.'));
          return;
        }

        this.peer = new Peer({
          debug: 1,
          config: {
            iceServers: [
              { urls: 'stun:stun.l.google.com:19302' },
              { urls: 'stun:global.stun.twilio.com:3478' }
            ]
          }
        });

        this.peer.on('open', (myId) => {
          this.peerId = myId;
          const conn = this.peer.connect(hostPeerId, {
            reliable: true,
            metadata: { player: this.localPlayer }
          });

          this.hostConnection = conn;

          conn.on('open', () => {
            conn.send({
              type: 'JOIN_REQUEST',
              player: this.localPlayer
            });
            if (this.onConnectedCallback) this.onConnectedCallback();
            resolve({ roomCode: this.roomCode, hostId: hostPeerId });
          });

          conn.on('data', (data) => {
            if (this.onMessageCallback) this.onMessageCallback(data, 'host');
          });

          conn.on('close', () => {
            console.warn('Disconnected from host.');
            if (this.onPlayerLeftCallback) this.onPlayerLeftCallback('host');
          });

          conn.on('error', (err) => {
            console.error('Connection error with host:', err);
            if (this.onErrorCallback) this.onErrorCallback(err);
            reject(err);
          });
        });

        this.peer.on('error', (err) => {
          console.error('Peer Client Error:', err);
          if (this.onErrorCallback) this.onErrorCallback(err);
          reject(err);
        });
      } catch (e) {
        reject(e);
      }
    });
  }

  handleIncomingConnection(conn) {
    conn.on('open', () => {
      this.connections.set(conn.peer, conn);
    });

    conn.on('data', (data) => {
      if (data.type === 'JOIN_REQUEST') {
        const player = { ...data.player, peerId: conn.peer };
        if (this.onPlayerJoinedCallback) {
          const accepted = this.onPlayerJoinedCallback(player);
          if (!accepted) {
            conn.send({ type: 'JOIN_REJECTED', reason: 'Table full or game in progress.' });
            conn.close();
            return;
          }
        }
      }

      if (this.onMessageCallback) {
        this.onMessageCallback(data, conn.peer);
      }
    });

    conn.on('close', () => {
      this.connections.delete(conn.peer);
      if (this.onPlayerLeftCallback) this.onPlayerLeftCallback(conn.peer);
    });

    conn.on('error', (err) => {
      console.error('Error on peer connection:', conn.peer, err);
      this.connections.delete(conn.peer);
      if (this.onPlayerLeftCallback) this.onPlayerLeftCallback(conn.peer);
    });
  }

  registerCallbacks(callbacks) {
    this.onMessageCallback = callbacks.onMessage || null;
    this.onPlayerJoinedCallback = callbacks.onPlayerJoined || null;
    this.onPlayerLeftCallback = callbacks.onPlayerLeft || null;
    this.onConnectedCallback = callbacks.onConnected || null;
    this.onErrorCallback = callbacks.onError || null;
  }

  /**
   * Host sends message to a specific peer or broadcasts to all peers
   */
  send(data, targetPeerId = null) {
    if (this.isHost) {
      if (targetPeerId) {
        const conn = this.connections.get(targetPeerId);
        if (conn && conn.open) conn.send(data);
      } else {
        // Broadcast to all connected clients
        for (const conn of this.connections.values()) {
          if (conn && conn.open) {
            conn.send(data);
          }
        }
      }
    } else {
      // Client sends to host
      if (this.hostConnection && this.hostConnection.open) {
        this.hostConnection.send(data);
      }
    }
  }

  /**
   * Broadcasts table chat message
   */
  sendChat(senderName, text) {
    this.send({
      type: 'CHAT_MESSAGE',
      sender: senderName,
      text: text,
      timestamp: Date.now()
    });
  }

  disconnect() {
    if (this.hostConnection) {
      this.hostConnection.close();
      this.hostConnection = null;
    }
    for (const conn of this.connections.values()) {
      conn.close();
    }
    this.connections.clear();
    if (this.peer) {
      this.peer.destroy();
      this.peer = null;
    }
  }
}

window.NetworkEngine = NetworkEngine;
