# Backend

The Express API stores tasks, posts, and users in MongoDB. User passwords are stored as salted scrypt hashes.

1. Make sure MongoDB is running.
2. Copy `.env.example` to `.env`, set `JWT_SECRET` to a long random value, and set `MONGODB_URI` if your database is not the local default.
3. Run `npm install` once, then start the API with `npm run dev`.

The API listens on port `3000` by default. Registration and login are available at `/api/auth/register` and `/api/auth/login`; successful responses set the signed JWT in an HttpOnly `pw_token` cookie that expires after one day. The cookie appears in browser DevTools under Application → Cookies and is not readable from JavaScript. In Postman, send a JSON `POST` to `http://localhost:3000/api/auth/login` with `{"email":"you@example.com","password":"your-password"}` and enable its cookie jar to retain the `Set-Cookie` response. Use `POST /api/auth/logout` to clear the cookie. Start the frontend with `npm run dev` in `frontend`; Vite proxies `/api` requests to the backend. Set `FRONTEND_ORIGIN` to the frontend origin when using a separate frontend host, and set `VITE_BACKEND_URL` in the frontend environment if the API uses another address.

Tasks accept up to five PNG/JPG attachments, each up to 5 MB. Add attachments when creating a task or select them on the task details page and click **Save attachments**. When all three Cloudinary settings (`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET`) are configured in the backend `.env`, attachments are uploaded as authenticated Cloudinary assets. If no Cloudinary settings are provided, attachments are stored in `backend/uploads/task-attachments`; this local storage is suitable for development but may not persist on ephemeral hosting. Partial Cloudinary configuration returns an error rather than falling back.

New tasks must be created while signed in. The backend verifies the `pw_token` cookie against `JWT_SECRET`, confirms the user still exists in MongoDB, and stores the account's MongoDB ID in the task's `userId` field. For older tasks without `userId`, AI access is allowed only if the task owner exactly matches the account email or a unique account name; the backend then saves that account ID on the task. Tasks without a safe ownership match must be recreated or assigned an owner ID in MongoDB.

`POST /api/ai/analyse` accepts `{"taskId":"<task id>"}` and returns `{"analysis":"..."}`. `POST /api/ai/summary` accepts the same body and returns `{"summary":"..."}`. `POST /api/ai/ask` accepts `{"taskId":"<task id>","question":"..."}` and returns `{"answer":"...","sources":"..."}`. All three endpoints require the signed-in user's cookie and only load tasks whose `userId` matches that user's MongoDB ID. They load the task and its image attachments, and use `GEMINI_API_KEY` from the backend `.env` with the Gemini API. They retry transient provider errors and fall back from Gemini 3.8 Flash to Gemini 3.6 Flash and Gemini 3.5 Flash-Lite. Validation errors return HTTP 400 with a `message` and field-specific `errors`.

The Postman collection at `postman/PulseWorks-AI.postman_collection.json` includes a login → create task → analyse/summary/ask flow. Set its `email` and `password` collection variables to a test account; Postman retains the `pw_token` cookie and the collection stores the created task and user IDs for subsequent requests.

To run the standalone Gemini check, set `GEMINI_API_KEY` in the backend `.env` and run `node src\gemini-test.js` from the backend directory.
