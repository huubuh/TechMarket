importScripts('https://www.gstatic.com/firebasejs/9.22.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/9.22.0/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: "AIzaSyBh_DibiqVuE0eHgFGA1PcM9U1HN2-7OvM",
  authDomain: "khoaluantotnghiep-84c1f.firebaseapp.com",
  projectId: "khoaluantotnghiep-84c1f",
  storageBucket: "khoaluantotnghiep-84c1f.firebasestorage.app",
  messagingSenderId: "55132675576",
  appId: "1:55132675576:web:9b01592e13505021fa8a0d",
  measurementId: "G-BDBYJPE9W8"
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  console.log('[firebase-messaging-sw.js] Received background message: ', payload);
  const notificationTitle = payload.notification?.title || 'PC Market Thông báo';
  const notificationOptions = {
    body: payload.notification?.body || '',
    icon: '/favicon.ico',
    data: payload.data,
  };

  self.registration.showNotification(notificationTitle, notificationOptions);
});
