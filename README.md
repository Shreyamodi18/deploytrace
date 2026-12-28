# DeployTrace
A deployment log that shows what changed before something broke.

## Features
- Add services and record deployments with their time
- Raise incidents with severity and update their status
- List same-service deployments from the 24 hours before each incident
- Show unresolved incidents and average resolution time

## Tech and architecture
React (Vite) client → Express REST API → MongoDB Atlas (Mongoose).
`client/` holds the UI; `server/src/` holds the routes and models.

## Run
Needs Node.js 20.6+ and a MongoDB database.

Create `server/.env`:

    MONGO_URI=your-connection-string

Then, in two terminals:

    cd server && npm install && npm run dev
    cd client && npm install && npm run dev

Open http://localhost:5173

## Screenshots
![Dashboard](screenshots/dashboard.png)
![Incidents](screenshots/incidents.png)

## Testing (manual)
- Deployments after an incident, over 24 hours old, or from another service are not listed.
- A status update with no status returns 400.

## Known limitations
No login or automated tests. Deployments are entered manually. One database query runs per incident. The server sets public DNS servers to work around an Atlas lookup failure on my machine.

## Code0 usage
1. **Cause matching:** Code0 explained the 24-hour query. I verified it with services with and without earlier deployments. No code change.
2. **Validation review:** Code0 listed seven issues. Its missing-incident claim was wrong, but an empty status update was a real bug. I fixed it and confirmed it returns 400.
3. **Deployment time:** Code0 drafted the change, but it had an extra bracket and its edits failed to apply. I made the edit manually and tested the cutoff.