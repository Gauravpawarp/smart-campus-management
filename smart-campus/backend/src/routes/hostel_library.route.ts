import { Hono } from 'hono';
import { HostelLibraryController } from '../controllers/hostel_library.controller.js';
import { authMiddleware } from '../middleware/authMiddleware.js';

export const hostelLibraryRoute = new Hono();

// Hostel Endpoints
hostelLibraryRoute.get('/hostel/rooms', authMiddleware(), HostelLibraryController.getRooms);
hostelLibraryRoute.post('/hostel/allocate', authMiddleware(['admin']), HostelLibraryController.allocateRoom);

// Library Endpoints
hostelLibraryRoute.get('/library/books', authMiddleware(), HostelLibraryController.getBooks);
hostelLibraryRoute.get('/library/my-issues', authMiddleware(), HostelLibraryController.getMyIssuedBooks);
hostelLibraryRoute.post('/library/issue', authMiddleware(['admin', 'faculty']), HostelLibraryController.issueBook);
