/*
 * Offline check-in. Runs without Next.js or any network access.
 * Reads the device key the app stored in IndexedDB, signs the claim exactly as
 * src/lib/protocol/claims.ts does, and puts it in the queue the app flushes when back online.
 */
(function () {
  'use strict';

  function show(title, body, ok) {
    document.getElementById('title').textContent = title;
    document.getElementById('body').textContent = body;
    var b = document.getElementById('badge');
    b.textContent = ok ? 'Saved on this phone' : 'Offline';
    b.className = ok ? 'badge ok' : 'badge';
  }

  function b64url(bytes) {
    var s = '';
    for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function req(r) {
    return new Promise(function (resolve, reject) {
      r.onsuccess = function () { resolve(r.result); };
      r.onerror = function () { reject(r.error); };
    });
  }

  function openDb() {
    return new Promise(function (resolve, reject) {
      var r = indexedDB.open('upasthiti');
      r.onupgradeneeded = function () { r.transaction.abort(); }; // nothing set up on this phone
      r.onsuccess = function () { resolve(r.result); };
      r.onerror = function () { reject(r.error); };
    });
  }

  async function run() {
    var m = location.pathname.match(/^\/c\/([a-z0-9]{6,32})\/?$/);
    var q = new URLSearchParams(location.search);
    var slot = Number(q.get('s'));
    var token = q.get('t') || '';
    if (!m || !Number.isSafeInteger(slot) || !/^[A-Za-z0-9_-]{11}$/.test(token)) {
      return show("This isn't a check-in code", 'Scan the code on your classroom screen again.');
    }

    var db;
    try { db = await openDb(); } catch (e) { db = null; }
    if (!db || !db.objectStoreNames.contains('devices')) {
      return show("This phone isn't set up yet", 'Sign in to Upasthiti once while you have a connection, then you can check in offline.');
    }
    var meta = await req(db.transaction('meta').objectStore('meta').get('lastUserId'));
    var device = meta && (await req(db.transaction('devices').objectStore('devices').get(meta.value)));
    if (!device) {
      return show("This phone isn't set up yet", 'Sign in to Upasthiti once while you have a connection, then you can check in offline.');
    }

    var nonce = new Uint8Array(12);
    crypto.getRandomValues(nonce);
    var fields = {
      sessionId: m[1],
      studentId: device.studentId,
      deviceId: device.deviceId,
      slot: slot,
      token: token,
      nonce: b64url(nonce),
      deviceTime: new Date().toISOString(),
    };
    var message = ['upasthiti/claim/v1', fields.sessionId, fields.studentId, fields.deviceId, String(fields.slot), fields.token, fields.nonce, fields.deviceTime].join('|');
    var sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, device.keyPair.privateKey, new TextEncoder().encode(message));

    var tx = db.transaction('queue', 'readwrite');
    tx.objectStore('queue').put({
      id: fields.sessionId + ':' + fields.studentId,
      userId: meta.value,
      sessionId: fields.sessionId,
      fields: fields,
      signature: b64url(new Uint8Array(sig)),
      createdAt: Date.now(),
    });
    await new Promise(function (resolve, reject) { tx.oncomplete = resolve; tx.onerror = function () { reject(tx.error); }; });

    show(
      'Check-in saved',
      "You're offline, so your check-in was signed and stored on this phone. It will be sent the next time you open Upasthiti with a connection. Because it arrives late, your teacher may ask you to confirm you were there.",
      true
    );
  }

  run().catch(function () {
    show("Couldn't save your check-in", 'Tell your teacher, or try again when you have a connection.');
  });
})();
