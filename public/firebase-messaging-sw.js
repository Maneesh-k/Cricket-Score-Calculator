importScripts('https://www.gstatic.com/firebasejs/9.0.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/9.0.0/firebase-messaging-compat.js');

// This is required to initialize Firebase in the service worker with the new runzy-app config
const firebaseConfig = {
  apiKey: "AIzaSyBFb0mCquonWHrKiY87eHBn7oSy6nr8WeE",
  authDomain: "runzy-app.firebaseapp.com",
  projectId: "runzy-app",
  storageBucket: "runzy-app.firebasestorage.app",
  messagingSenderId: "1003154471254",
  appId: "1:1003154471254:web:6ad81bc75218c4e52d3ef7"
};

firebase.initializeApp(firebaseConfig);
const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  console.log('[firebase-messaging-sw.js] Received background message ', payload);
  const notificationTitle = payload.notification.title;
  const notificationOptions = {
    body: payload.notification.body,
    icon: '/vite.svg'
  };

  self.registration.showNotification(notificationTitle, notificationOptions);
});
