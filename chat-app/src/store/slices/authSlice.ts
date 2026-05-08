import { createSlice, createAsyncThunk, type PayloadAction } from '@reduxjs/toolkit';
import type { AuthState, User } from '../../types';

const API = 'http://localhost:5000/api';

const toUser = (data: any): User => ({
  id: data.user.id,
  name: data.user.username,
  avatar: data.user.avatar ?? '',
  isOnline: true,
  email: '',
  phone: '',
  bio: '',
  status: '',
  statusMessage: '',
  username: ''
});

export const login = createAsyncThunk('auth/login', async (
  { email, password }: { email: string; password: string },
  { rejectWithValue }
) => {
  try {
    const res = await fetch(`${API}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (!res.ok) return rejectWithValue(data.message ?? 'Identifiants incorrects');
    localStorage.setItem('token', data.token);
    return toUser(data);
  } catch {
    return rejectWithValue('Impossible de contacter le serveur');
  }
});

export const register = createAsyncThunk('auth/register', async (
  body: { username: string; email: string; password: string },
  { rejectWithValue }
) => {
  try {
    const res = await fetch(`${API}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!res.ok) return rejectWithValue(data.message ?? 'Erreur inscription');
    localStorage.setItem('token', data.token);
    return toUser(data);
  } catch {
    return rejectWithValue('Impossible de contacter le serveur');
  }
});

const initialState: AuthState = {
  currentUser: null,
  isAuthenticated: false,
  isLoading: false,
  error: null,
  user: undefined
};


const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    logout(state) {
      state.isAuthenticated = false;
      state.currentUser = null;
      state.error = null;
      localStorage.removeItem('token');
    },
    setCurrentUser(state, action: PayloadAction<any>) {
      const u = action.payload
      state.currentUser = {
        id:            u._id ?? u.id,
        name:          u.name ?? u.username,
        username:      u.username ?? '',
        email:         u.email ?? '',
        phone:         u.phone ?? '',
        bio:           u.bio ?? '',
        status:        u.status ?? 'online',
        statusMessage: u.statusMessage ?? '',
        avatar:        u.avatar ?? '',
        isOnline:      u.isOnline ?? true,
      }
      state.isAuthenticated = true
    },
  },
  extraReducers: builder => {
    builder
      .addCase(login.pending, state => { state.isLoading = true; state.error = null; })
      .addCase(login.fulfilled, (state, action) => {
        state.isLoading = false;
        state.isAuthenticated = true;
        state.currentUser = action.payload;
      })
      .addCase(login.rejected, (state, action) => {
        state.isLoading = false;
        state.error = (action.payload as string) ?? 'Erreur inconnue';
      })
      .addCase(register.pending, state => { state.isLoading = true; state.error = null; })
      .addCase(register.fulfilled, (state, action) => {
        state.isLoading = false;
        state.isAuthenticated = true;
        state.currentUser = action.payload;
      })
      .addCase(register.rejected, (state, action) => {
        state.isLoading = false;
        state.error = (action.payload as string) ?? 'Erreur inconnue';
      });
  },
});

export const { logout, setCurrentUser } = authSlice.actions;
export default authSlice.reducer;