
/* SUKOON Firebase Initialization */

(function () {
  if (!window.firebase || !window.SUKOON_FIREBASE_CONFIG) {
    console.error("SUKOON: Firebase SDK or config missing.");
    return;
  }

  if (!firebase.apps.length) {
    firebase.initializeApp(window.SUKOON_FIREBASE_CONFIG);
  }

  window.SUKOON_FIREBASE_APP = firebase.app();
  window.SUKOON_FIREBASE_DB = firebase.firestore();

  console.log("SUKOON Firebase connected successfully.");
})();
