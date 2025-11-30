# Getting Started with Create React App

This project was bootstrapped with [Create React App](https://github.com/facebook/create-react-app).

## Available Scripts

In the project directory, you can run:

### `npm start`

Runs the app in the development mode.\
Open [http://localhost:3000](http://localhost:3000) to view it in your browser.

The page will reload when you make changes.\
You may also see any lint errors in the console.

### `npm test`

Launches the test runner in the interactive watch mode.\
See the section about [running tests](https://facebook.github.io/create-react-app/docs/running-tests) for more information.

### `npm run build`

Builds the app for production to the `build` folder.\
It correctly bundles React in production mode and optimizes the build for the best performance.

The build is minified and the filenames include the hashes.\
Your app is ready to be deployed!

See the section about [deployment](https://facebook.github.io/create-react-app/docs/deployment) for more information.

### `npm run eject`

**Note: this is a one-way operation. Once you `eject`, you can't go back!**

If you aren't satisfied with the build tool and configuration choices, you can `eject` at any time. This command will remove the single build dependency from your project.

Instead, it will copy all the configuration files and the transitive dependencies (webpack, Babel, ESLint, etc) right into your project so you have full control over them. All of the commands except `eject` will still work, but they will point to the copied scripts so you can tweak them. At this point you're on your own.

You don't have to ever use `eject`. The curated feature set is suitable for small and middle deployments, and you shouldn't feel obligated to use this feature. However we understand that this tool wouldn't be useful if you couldn't customize it when you are ready for it.

## Learn More

You can learn more in the [Create React App documentation](https://facebook.github.io/create-react-app/docs/getting-started).

To learn React, check out the [React documentation](https://reactjs.org/).

### Code Splitting

This section has moved here: [https://facebook.github.io/create-react-app/docs/code-splitting](https://facebook.github.io/create-react-app/docs/code-splitting)

### Analyzing the Bundle Size

This section has moved here: [https://facebook.github.io/create-react-app/docs/analyzing-the-bundle-size](https://facebook.github.io/create-react-app/docs/analyzing-the-bundle-size)

### Making a Progressive Web App

This section has moved here: [https://facebook.github.io/create-react-app/docs/making-a-progressive-web-app](https://facebook.github.io/create-react-app/docs/making-a-progressive-web-app)

### Advanced Configuration

This section has moved here: [https://facebook.github.io/create-react-app/docs/advanced-configuration](https://facebook.github.io/create-react-app/docs/advanced-configuration)

### Deployment

This section has moved here: [https://facebook.github.io/create-react-app/docs/deployment](https://facebook.github.io/create-react-app/docs/deployment)

### `npm run build` fails to minify

This section has moved here: [https://facebook.github.io/create-react-app/docs/troubleshooting#npm-run-build-fails-to-minify](https://facebook.github.io/create-react-app/docs/troubleshooting#npm-run-build-fails-to-minify)

## Cart & Checkout (added)

This project includes a demo cart and checkout UI implemented in React for the Tribal Handicrafts storefront.

- Header cart icon with a live count updates when you click "Add to Cart".
- Clicking "Add to Cart" opens the cart drawer so users get immediate feedback.
- The cart drawer shows product thumbnails, price, remove buttons, and total amount.
- Checkout opens a modal with clear, spaced payment options — Debit Card, Credit Card, and UPI.

UPI behavior
- When you select the UPI option a small downward arrow appears — click it to open the UPI list.
- The UPI list shows commonly used apps (Paytm, Google Pay, PhonePe, BHIM, Supermoney, famPay). Click an app to mark it selected.

Notes
- This is a demo flow — no real payment gateway is connected.
- Cart contents persist in localStorage across reloads under the key `cart_v1`.

How to try locally
1. Install dependencies:

```powershell
npm install
```

2. Start the dev server:

```powershell
npm start
```

3. Open http://localhost:3000 and test "Add to Cart", checkout, and UPI flow.

### Running the demo backend (Razorpay order creation)
This project includes a small demo Express server in `server/` that creates Razorpay orders using test keys. It's used only to create orders (server-side) — keys must stay secret.

1. Open a second terminal and install server dependencies:

```powershell
cd server
npm install
```

2. Provide test credentials via a `.env` file inside `server/` with these keys (Razorpay test keys):

```
RAZORPAY_KEY_ID=rzp_test_xxxxx
RAZORPAY_KEY_SECRET=xxxxxx
PORT=4000
```

3. Start the server:

```powershell
npm start
```

You can also start the demo server from the workspace root with:

```powershell
npm run server
```

4. Front-end will call the backend at `/api/create-order`.

Configuration options (pick one):

- Recommended — Direct backend URL (avoids CRA proxy logging errors when the backend is down):

	Create `.env` in the project root and set:

	```
	REACT_APP_API_URL=http://localhost:4000
	```

	The frontend will then make direct requests to the demo server (CORS is enabled on the server). This prevents the Create React App proxy from printing ECONNREFUSED messages to the dev server console when the backend is offline.

- Or use CRA proxy (older approach):

	The repository contains a `proxy` entry in `package.json`. When running the React dev server, requests to `/api/*` will be proxied to `http://localhost:4000`. If that backend is not running, the dev server will print `ECONNREFUSED` proxy errors — that's expected behavior for a down backend.

Notes about payment flow
- I wired a demo Razorpay integration for card and UPI flows — when you click Pay, a server order is created and Razorpay Checkout opens with test keys.
- Card numbers are not collected by the app (Razorpay checkout collects them securely). For UPI, the UI asks for a UPI ID which is sent as `prefill.vpa` to Razorpay.
- Cash on Delivery is a front-end/demo flow — it does not call Razorpay.

Troubleshooting: Unexpected token '<' (HTML returned)
- If you see a browser error like "Unexpected token '<'" when paying, that means the frontend tried to parse an HTML page (often index.html) as JSON.
- Common causes: the React dev server is handling the /api request (no backend running), or the backend returned an HTML error page.

How to fix it
1. Make sure the demo server is running in the `server/` folder (start it using `npm run server` from the root or `cd server && npm start`).
2. Either set `REACT_APP_API_URL=http://localhost:4000` in a root `.env` or rely on the proxy (the repo now contains `proxy` set to `http://localhost:4000` in `package.json`).
3. After making `.env` changes, restart the React dev server.

Deprecation warning in Node logs
- You may also see a deprecation warning in your terminal: "The `util._extend` API is deprecated." This warning comes from a dependency and is non-blocking for the demo. It doesn't affect functionality. If desired we can attempt to upgrade deep dependencies to remove the warning, but it isn't required for normal development or testing.

The frontend uses the value of `REACT_APP_API_URL` (if set) otherwise it defaults to `http://localhost:4000` so it will call the demo server directly at `http://localhost:4000/api/create-order`.

If you want, I can add a small orders table or save order metadata on the server for persistence.

Admin & Server persistence (SQLite)
---------------------------------
I've added server-side persistence using SQLite (file: `server/orders.db`) and a tiny admin page at `http://localhost:4000/admin` that shows saved orders (demo-only, no auth). To use these features:

1. Install server dependencies (if you haven't):

```powershell
cd server
npm install
```

2. Start the server (ensure RAZORPAY keys set in `server/.env` if you test payments):

```powershell
npm start
```

3. Visit:
- Frontend: http://localhost:3000
- Admin (server): http://localhost:4000/admin

Webhooks
--------
The server accepts a Razorpay webhook at `/webhook/razorpay`. To test webhooks locally you can use a tunnelling tool (like ngrok) and register the forwarded URL in Razorpay dashboard, or use Razorpay's test webhooks feature. Set `RAZORPAY_WEBHOOK_SECRET` in `server/.env` and configure the same secret in the Razorpay webhook settings.

When a webhook arrives the server verifies the signature, then updates the stored order status if the order or payment id matches an existing row.

Security note: the admin page and endpoints are purposely simple (no authentication) for demo purposes; do not publish this server as-is to production.

Authentication demo
-------------------
The repo includes a small demo authentication flow. The server exposes these endpoints:

- POST /api/auth/register — body: { firstName, lastName, email, mobile, password, role }
- POST /api/auth/login — body: { email, password, role }

The frontend login/register UI is at /login and allows selecting one of the four roles (Admin / Artisan / Customer / Cultural Consultant). The server stores users in SQLite (users table); password are hashed using bcryptjs.

Important: This is a demo authentication implementation for local testing. There is no production-level session management or authentication (no JWT, no secure cookies). If you want real auth, I can help add JWT sessions and proper password reset flows.
