import { createSlice, createAsyncThunk, type PayloadAction } from '@reduxjs/toolkit'
import type { User, ProfileFormData } from '../../types'

interface AuthState {
  currentUser: User | null
  isAuthenticated: boolean
  isLoading: boolean
  error: string | null
}

const API = 'http://localhost:5000/api'

const toUser = (data: any): User => ({
  id:            data.user?._id ?? data.user?.id,
  name:          data.user?.name ?? data.user?.username,
  username:      data.user?.username ?? '',
  email:         data.user?.email ?? '',
  phone:         data.user?.phone ?? '',
  bio:           data.user?.bio ?? '',
  status:        data.user?.status ?? 'online',
  statusMessage: data.user?.statusMessage ?? '',
  avatar:        data.user?.avatar ?? '',
  isOnline:      true,
})

export const login = createAsyncThunk('auth/login', async (
  { email, password }: { email: string; password: string },
  { rejectWithValue }
) => {
  try {
    const res = await fetch(`${API}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    })
    const data = await res.json()
    if (!res.ok) return rejectWithValue(data.message ?? 'Identifiants incorrects')
    localStorage.setItem('token', data.token)
    return toUser(data)
  } catch {
    return rejectWithValue('Impossible de contacter le serveur')
  }
})

export const register = createAsyncThunk('auth/register', async (
  body: { username: string; email: string; password: string },
  { rejectWithValue }
) => {
  try {
    const res = await fetch(`${API}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    const data = await res.json()
    if (!res.ok) return rejectWithValue(data.message ?? 'Erreur inscription')
    localStorage.setItem('token', data.token)
    return toUser(data)
  } catch {
    return rejectWithValue('Impossible de contacter le serveur')
  }
})

const initialState: AuthState = {
  currentUser:     null,
  isAuthenticated: false,
  isLoading:       false,
  error:           null,
}

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setCurrentUser(state, action: PayloadAction<any>) {
      state.currentUser = {
        id:            action.payload._id ?? action.payload.id,
        name:          action.payload.name ?? action.payload.username,
        username:      action.payload.username ?? '',
        email:         action.payload.email ?? '',
        phone:         action.payload.phone ?? '',
        bio:           action.payload.bio ?? '',
        status:        action.payload.status ?? 'online',
        statusMessage: action.payload.statusMessage ?? '',
        avatar:        action.payload.avatar ?? '',
        isOnline:      action.payload.isOnline ?? true,
      }
      state.isAuthenticated = true
    },
    updateProfile(state, action: PayloadAction<ProfileFormData>) {
      if (!state.currentUser) return
      const { name, username, email, phone, bio, status, statusMessage, avatar } = action.payload
      state.currentUser = {
        ...state.currentUser,
        name:          name          ?? state.currentUser.name,
        username:      username      ?? state.currentUser.username,
        email:         email         ?? state.currentUser.email,
        phone:         phone         ?? '',
        bio:           bio           ?? '',
        status:        status        ?? state.currentUser.status,
        statusMessage: statusMessage ?? '',
        avatar:        avatar        ?? '',
        isOnline:      (status ?? state.currentUser.status) !== 'offline',
        initials:      (name ?? state.currentUser.name)
          .split(' ').map((w: string) => w[0]).join('').toUpperCase().slice(0, 2),
      }
    },
    logout(state) {
      state.currentUser     = null
      state.isAuthenticated = false
      state.error           = null
      localStorage.removeItem('token')
    },
  },
  extraReducers: builder => {
    builder
      .addCase(login.pending,     state => { state.isLoading = true; state.error = null })
      .addCase(login.fulfilled,   (state, action) => {
        state.isLoading      = false
        state.isAuthenticated = true
        state.currentUser    = action.payload
      })
      .addCase(login.rejected,    (state, action) => {
        state.isLoading = false
        state.error     = (action.payload as string) ?? 'Erreur inconnue'
      })
      .addCase(register.pending,  state => { state.isLoading = true; state.error = null })
      .addCase(register.fulfilled, (state, action) => {
        state.isLoading      = false
        state.isAuthenticated = true
        state.currentUser    = action.payload
      })
      .addCase(register.rejected, (state, action) => {
        state.isLoading = false
        state.error     = (action.payload as string) ?? 'Erreur inconnue'
      })
  },
})

export const { setCurrentUser, updateProfile, logout } = authSlice.actions
export default authSlice.reducer