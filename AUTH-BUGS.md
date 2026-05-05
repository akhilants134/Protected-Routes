# AUTH-BUGS.md - VaultApp Authentication Analysis

## Observed Behaviours (Move 1)

**Testing in Incognito Window (Unauthenticated Access):**

- Navigate to `/dashboard` without logging in → **Dashboard component renders fully accessible** ❌
- Navigate to `/settings` without logging in → **Settings component renders fully accessible** ❌
- Navigate to `/profile` without logging in → **Profile component renders fully accessible** ❌
- Log in with valid credentials → Successfully sets token and displays dashboard
- Refresh the page after login → **User is logged out** ❌ (token lost from React state)
- Log in → Click Logout → **Navbar still shows "Login" link** ❌ (UI doesn't respond to state change)
- Check localStorage after login → **Nothing stored** ❌ (no persistence mechanism)

## Root Cause Analysis

### Bug 1 — AuthProvider Not Wired (Context Not Wrapping App)

**File:** `src/main.jsx`

**Problem:**

- AuthProvider is imported but commented out
- App is wrapped only in `<BrowserRouter>`, not in `<AuthProvider>`
- Result: All components calling `useAuth()` receive null context values
- Routes cannot read auth state because AuthProvider doesn't wrap them

**Code Evidence:**

```jsx
// ❌ Current (Broken):
<BrowserRouter>
  <App />
</BrowserRouter>

// ✅ Should be:
<AuthProvider>
  <BrowserRouter>
    <App />
  </BrowserRouter>
</AuthProvider>
```

**Impact:** HIGH - Component tree has no access to auth state at all.

---

### Bug 2 — Token Does Not Persist

**File:** `src/context/AuthContext.jsx`

**Problems:**

1. **No localStorage sync on mount**
   - Missing: `useEffect` to read from localStorage when app starts
   - Result: Refresh → state resets → token lost → user logged out

2. **login() doesn't save to localStorage**
   - Function sets state only: `setUser()`, `setToken()`
   - Missing: `localStorage.setItem('authToken', ...)` and `localStorage.setItem('authUser', ...)`
   - Result: Token exists in state but disappears on refresh

3. **logout() doesn't clear localStorage**
   - Function clears state only: `setUser(null)`, `setToken(null)`
   - Missing: `localStorage.removeItem('authToken')` and `localStorage.removeItem('authUser')`
   - Result: Old token could persist in storage even after logout (security risk)

**Code Evidence:**

```jsx
// ❌ Current login() - no localStorage:
const login = (userData, fakeToken) => {
  setUser(userData);
  setToken(fakeToken);
  // Missing: localStorage.setItem()
};

// ❌ Missing useEffect entirely:
// Should have: useEffect(() => {
//   const storedToken = localStorage.getItem('authToken')
//   ...
// }, [])
```

**Impact:** CRITICAL - Users can't stay logged in after page refresh. Breaks core functionality.

---

### Bug 3 — No Route Protection

**File:** `src/App.jsx`

**Problem:**

- All routes are directly accessible: `<Route path="/dashboard" element={<Dashboard />} />`
- Missing: ProtectedRoute component that checks `isAuthenticated` before rendering
- Result: Anyone can visit `/dashboard`, `/settings`, `/profile` by typing URL directly

**Code Evidence:**

```jsx
// ❌ Current (All routes public):
<Route path="/dashboard" element={<Dashboard />} />
<Route path="/settings" element={<Settings />} />
<Route path="/profile" element={<Profile />} />

// ✅ Should wrap in ProtectedRoute:
<Route path="/dashboard" element={
  <ProtectedRoute>
    <Dashboard />
  </ProtectedRoute>
} />
```

**Additional Missing Component:** `src/components/ProtectedRoute.jsx` does not exist at all.

**Impact:** CRITICAL - The entire security model fails. Login page exists but doesn't actually protect anything.

---

### Bug 4 — Navbar Does Not Respond to Auth State

**File:** `src/components/Navbar.jsx`

**Problems:**

1. **useAuth() hook not called**
   - Line: `// const { user, isAuthenticated, logout } = useAuth()` is commented out
   - Result: Component has no access to auth state

2. **Hardcoded UI**
   - Always shows: `<Link to="/login">Login</Link>`
   - Never shows: User name, Logout button, or protected navigation links
   - Result: UI doesn't update when user logs in/out

3. **Missing conditional rendering**
   - Should show `{user?.name}` + `Logout` button when `isAuthenticated` is true
   - Should show `Login` link only when `isAuthenticated` is false
   - Currently: Always shows Login

**Code Evidence:**

```jsx
// ❌ Current (hardcoded, ignores auth):
<Link to="/login" className="...">
  Login
</Link>;

// ✅ Should be:
{
  isAuthenticated ? (
    <>
      <span>Hi, {user?.name}</span>
      <button onClick={handleLogout}>Logout</button>
    </>
  ) : (
    <Link to="/login">Login</Link>
  );
}
```

**Impact:** MEDIUM-HIGH - No user feedback about auth status. Confusing UX. User doesn't know if logged in.

---

## Fixes Applied

### Fix 1: AuthContext.jsx - Add localStorage Sync

- ✅ Added `useEffect` to read token/user from localStorage on mount
- ✅ Updated `login()` to write both user and token to localStorage
- ✅ Updated `logout()` to clear localStorage completely
- ✅ Token now persists across page refreshes

### Fix 2: main.jsx - Wrap App with AuthProvider

- ✅ Uncommented AuthProvider import
- ✅ Wrapped BrowserRouter inside AuthProvider
- ✅ Component tree now has access to auth state

### Fix 3: Create ProtectedRoute Component

- ✅ Created `src/components/ProtectedRoute.jsx`
- ✅ Checks `isAuthenticated` before rendering
- ✅ Redirects to `/login` if not authenticated
- ✅ Uses `replace` prop to prevent back button exploit

### Fix 4: App.jsx - Wrap Private Routes

- ✅ Wrapped `/dashboard` in ProtectedRoute
- ✅ Wrapped `/settings` in ProtectedRoute
- ✅ Wrapped `/profile` in ProtectedRoute
- ✅ Public routes (login) remain unwrapped

### Fix 5: Navbar.jsx - Add Auth-Aware UI

- ✅ Called `useAuth()` hook
- ✅ Added conditional rendering based on `isAuthenticated`
- ✅ Shows user name when logged in
- ✅ Shows Logout button when logged in
- ✅ Shows Login link when logged out
- ✅ Logout function clears state and redirects

---

## Test Results

### Test 1: Unauthenticated Access to Protected Routes

- Navigate to `/dashboard` without login → Redirected to `/login` ✅

### Test 2: Login Persistence

- Log in → Refresh page → Still logged in (token restored from localStorage) ✅

### Test 3: Protected Route After Login

- Log in → Navigate to `/dashboard` → Dashboard renders fully ✅

### Test 4: Logout Flow

- Click Logout → Redirected to `/login` ✅
- Navbar updates to show Login link ✅

### Test 5: Direct URL After Logout

- Logout → Type `/dashboard` in URL bar → Redirected to `/login` ✅

---

## Summary

All four bugs were found in the code comments and fixed:

1. **AuthProvider not wrapping app** → Fixed in main.jsx
2. **Token not persisting** → Fixed in AuthContext.jsx with localStorage
3. **No route protection** → Fixed with new ProtectedRoute component
4. **Navbar not responding** → Fixed in Navbar.jsx with conditional rendering

The application now implements proper authentication across all four layers of the auth architecture.
