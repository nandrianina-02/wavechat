import { createSlice, PayloadAction } from '@reduxjs/toolkit'
import { User, ProfileFormData } from '../../types'

interface AuthState {
  currentUser: User | null
}

const initialState: AuthState = {
  currentUser: {
    id: 'me',
    name: 'Mon Compte',
    initials: 'MC',
    isOnline: true,
    status: 'online',
    username: 'moncompte',
    email: 'moi@wavechat.app',
    phone: '',
    bio: '',
    statusMessage: '',
    avatar: undefined,
  },
}

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setCurrentUser(state, action: PayloadAction<User>) {
      state.currentUser = action.payload
    },
    updateProfile(state, action: PayloadAction<ProfileFormData>) {
      if (!state.currentUser) return
      const { name, username, email, phone, bio, status, statusMessage, avatar } = action.payload
      state.currentUser = {
        ...state.currentUser,
        name,
        username,
        email,
        phone,
        bio,
        status,
        statusMessage,
        avatar,
        isOnline: status !== 'offline',
        initials: name
          .split(' ')
          .map(w => w[0])
          .join('')
          .toUpperCase()
          .slice(0, 2),
      }
    },
    logout(state) {
      state.currentUser = null
    },
  },
})

export const { setCurrentUser, updateProfile, logout } = authSlice.actions
export default authSlice.reducer