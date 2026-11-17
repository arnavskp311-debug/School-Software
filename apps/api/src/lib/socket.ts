import { Server as HttpServer } from 'http';
import { Server as SocketIOServer, Socket } from 'socket.io';

let io: SocketIOServer | null = null;

export function initSocketIO(httpServer: HttpServer, corsOrigin: string): SocketIOServer {
  io = new SocketIOServer(httpServer, {
    cors: {
      origin: [corsOrigin, 'http://localhost:3000', 'http://127.0.0.1:3000'],
      methods: ['GET', 'POST', 'PATCH'],
      credentials: true,
    },
    transports: ['websocket', 'polling'],
  });

  io.on('connection', (socket: Socket) => {
    console.log(`🔌 Socket connected: ${socket.id}`);

    // Join specific room (kitchen, waiters, admin, table)
    socket.on('join_room', (room: string) => {
      socket.join(room);
      console.log(`👤 Socket ${socket.id} joined room: ${room}`);
      socket.emit('joined_room', { room, success: true });
    });

    socket.on('leave_room', (room: string) => {
      socket.leave(room);
      console.log(`👤 Socket ${socket.id} left room: ${room}`);
    });

    socket.on('disconnect', (reason) => {
      console.log(`❌ Socket disconnected: ${socket.id} (${reason})`);
    });
  });

  return io;
}

export function getIO(): SocketIOServer {
  if (!io) {
    throw new Error('Socket.IO is not initialized! Call initSocketIO first.');
  }
  return io;
}

export function emitOrderCreated(order: any) {
  if (!io) return;
  // Broadcast to kitchen and admin
  io.to('room:kitchen').to('room:admin').emit('order:created', order);
  console.log(`📢 [Socket] Broadcast order:created #${order.id.slice(0, 8)} to kitchen & admin`);
}

export function emitOrderStatusUpdated(data: {
  orderId: string;
  tableId: string;
  tableNumber: string;
  status: string;
  updatedAt: string;
}) {
  if (!io) return;
  // Broadcast to table room (customer), kitchen, and admin
  io.to(`room:table:${data.tableId}`)
    .to('room:kitchen')
    .to('room:admin')
    .emit('order:status_updated', data);
  console.log(`📢 [Socket] Broadcast order:status_updated (${data.status}) for Table ${data.tableNumber}`);
}

export function emitWaiterOrderReady(order: any) {
  if (!io) return;
  // Broadcast to waiter room
  io.to('room:waiters').emit('waiter:order_ready', order);
  console.log(`📢 [Socket] Broadcast waiter:order_ready for Table ${order.table?.tableNumber || order.tableNumber}`);
}
