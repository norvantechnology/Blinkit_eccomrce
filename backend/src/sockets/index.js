let io = null;

const initSockets = (httpServer) => {
  const { Server } = require('socket.io');
  io = new Server(httpServer, {
    cors: { origin: true, credentials: true },
    path: '/socket.io',
  });

  io.on('connection', (socket) => {
    socket.on('order:join', (orderId) => {
      if (orderId && typeof orderId === 'string') {
        socket.join(`order:${orderId}`);
      }
    });
    socket.on('order:leave', (orderId) => {
      if (orderId && typeof orderId === 'string') {
        socket.leave(`order:${orderId}`);
      }
    });
  });

  return io;
};

const getIo = () => io;

module.exports = { initSockets, getIo };
