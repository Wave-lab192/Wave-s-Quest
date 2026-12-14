/* Wave's Quest cloud save (Firebase).
   The Claude artifact version syncs through claude.use('db'). The GitHub version has no Claude,
   so this file connects it to your own free Firebase project instead.

   HOW TO TURN IT ON: paste your Firebase web config into WQ_FIREBASE below (docs/cloud-save.md shows where to find it).
   These values are NOT secret. Google designs them to sit in public web pages. Your save is protected by
   the security rules in firebase/firestore.rules, which let only YOU read and write your own save. */
var WQ_FIREBASE = {
  apiKey: 'AIzaSyBC4HQcZGGalxYiMNwuaw34aV26sDxpkbI',
  authDomain: 'waves-quest.firebaseapp.com',
  projectId: 'waves-quest',
  appId: '1:932523859493:web:b9dfcc68e9ab8a27b0e9cc'
};

/* ---------- you do not need to edit below this line ---------- */
var WQ_CLOUD = (function () {
  var VER = '13.5.0', BASE = 'https://www.gstatic.com/firebasejs/' + VER + '/';
  var ready = null, user = null, listeners = [];
  function on() { return !!(WQ_FIREBASE.apiKey && WQ_FIREBASE.projectId); }
  function load(src) {
    return new Promise(function (ok, bad) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = bad; document.head.appendChild(s); });
  }
  // Load Firebase only when a config is filled in, so the game stays light and works offline without it.
  function boot() {
    if (ready) return ready;
    if (!on()) return (ready = Promise.resolve(false));
    ready = load(BASE + 'firebase-app-compat.js')
      .then(function () { return Promise.all([load(BASE + 'firebase-auth-compat.js'), load(BASE + 'firebase-firestore-compat.js')]); })
      .then(function () {
        firebase.initializeApp(WQ_FIREBASE);
        // Keeps working offline and catches up when the phone is back online.
        try { firebase.firestore().enablePersistence({ synchronizeTabs: true }).catch(function () {}); } catch (e) {}
        firebase.auth().getRedirectResult().catch(function () {});
        firebase.auth().onAuthStateChanged(function (u) { user = u; listeners.forEach(function (f) { f(u); }); });
        return true;
      })
      .catch(function (e) { console.warn('Cloud save could not load', e); return false; });
    return ready;
  }

  /* A save "ref" with the same shape the game already uses for the Claude db: get(), set(obj), onSnapshot(cb, err).
     The save is stored as one JSON text field. That keeps it exactly as it is on your device
     (Firestore cannot store some shapes, like lists inside lists) and adds a few plain fields for a quick look. */
  function wrapSnap(s) {
    return { exists: !!(s && s.exists), data: function () { var d = s.data(); try { return JSON.parse(d.json); } catch (e) { return null; } } };
  }
  function ref(name) {
    var doc = firebase.firestore().collection('users').doc(user.uid).collection('saves').doc(name);
    return {
      get: function () { return doc.get().then(wrapSnap); },
      set: function (obj) {
        var json = JSON.stringify(obj);
        if (json.length > 900000) console.warn('Save is close to the 1 MB cloud limit:', json.length, 'bytes');
        return doc.set({ v: obj.v || 1, xp: obj.xp || 0, savedAt: obj.savedAt || 0, resetAt: obj.resetAt || 0, json: json });
      },
      // update 54: read, merge and write in one transaction, so two devices saving at the same moment can't overwrite each other.
      // Transactions need the network: offline it fails and the game simply tries again later (no blind write waits in a queue).
      update: function (fn) {
        return firebase.firestore().runTransaction(function (tx) {
          return tx.get(doc).then(function (s) {
            var cur = null; if (s.exists) { try { cur = JSON.parse(s.data().json); } catch (e) { cur = null; } }
            var obj = fn(cur); if (!obj) return null;
            var json = JSON.stringify(obj);
            if (json.length > 900000) console.warn('Save is close to the 1 MB cloud limit:', json.length, 'bytes');
            tx.set(doc, { v: obj.v || 1, xp: obj.xp || 0, savedAt: obj.savedAt || 0, resetAt: obj.resetAt || 0, json: json });
            return obj;
          });
        });
      },
      onSnapshot: function (cb, err) { return doc.onSnapshot(function (s) { if (!s.metadata.hasPendingWrites) cb(wrapSnap(s)); }, err); }
    };
  }

  return {
    enabled: on,
    boot: boot,
    user: function () { return user; },
    onUser: function (f) { listeners.push(f); },
    ref: ref,
    signIn: function () {
      var p = new firebase.auth.GoogleAuthProvider();
      // A popup works on computers. Phones in app mode block popups, so fall back to a full-page redirect.
      return firebase.auth().signInWithPopup(p).catch(function (e) {
        if (e && (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment' || e.code === 'auth/cancelled-popup-request')) return firebase.auth().signInWithRedirect(p);
        throw e;
      });
    },
    signOut: function () { return firebase.auth().signOut(); }
  };
})();
