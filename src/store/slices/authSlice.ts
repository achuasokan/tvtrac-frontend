import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { authService } from '@/services/auth.service';
import { setSessionHint, clearSessionHint } from '@/lib/sessionHint';

export interface User {
  id: string;
  name: string;
  email: string;
  avatar: string;
  username: string;
  role: string;
  coverPhoto?: string;
  favoriteShows?: string[];
  favoriteMovies?: string[];
  watchlistShows?: string[];
  watchlistMovies?: string[];
  createdAt?: string;
}

interface AuthState {
  user: User | null;
  isLoading: boolean;
  error: string | null;
}

const initialState: AuthState = {
  user: null,
  isLoading: true, // true by default since we check on load
  error: null,
};

// Async thunk to fetch the current user
export const fetchCurrentUser = createAsyncThunk(
  'auth/fetchCurrentUser',
  async (_, { rejectWithValue }) => {
    try {
      const response = await authService.getCurrentUser();
      return response.user as User;
    } catch (error: any) {
      // 401s are normal if not logged in
      return rejectWithValue(error.response?.data?.message || 'Failed to authenticate');
    }
  }
);

// Async thunk to log out
export const logoutUser = createAsyncThunk(
  'auth/logoutUser',
  async (_, { rejectWithValue }) => {
    try {
      await authService.logout();
      // Redirect happens in the component or we could do it here
      return null;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || 'Failed to logout');
    }
  }
);

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setUser: (state, action: PayloadAction<User>) => {
      state.user = action.payload;
      state.isLoading = false;
      setSessionHint();
    },
    clearUser: (state) => {
      state.user = null;
      state.isLoading = false;
      clearSessionHint();
      if (typeof window !== 'undefined') {
        localStorage.removeItem('tvtrac_active_import_job_id');
      }
    }
  },
  extraReducers: (builder) => {
    // fetchCurrentUser
    builder.addCase(fetchCurrentUser.pending, (state) => {
      state.isLoading = true;
      state.error = null;
    });
    builder.addCase(fetchCurrentUser.fulfilled, (state, action) => {
      state.isLoading = false;
      state.user = action.payload;
      setSessionHint();
    });
    builder.addCase(fetchCurrentUser.rejected, (state, action) => {
      state.isLoading = false;
      state.user = null;
      state.error = action.payload as string;
      clearSessionHint();
    });

    // logoutUser
    builder.addCase(logoutUser.pending, (state) => {
      state.isLoading = true;
    });
    builder.addCase(logoutUser.fulfilled, (state) => {
      state.isLoading = false;
      state.user = null;
      clearSessionHint();
      if (typeof window !== 'undefined') {
        localStorage.removeItem('tvtrac_active_import_job_id');
      }
    });
    builder.addCase(logoutUser.rejected, (state) => {
      state.isLoading = false;
      // even if logout fails, we can clear the user state locally
      state.user = null;
      clearSessionHint();
      if (typeof window !== 'undefined') {
        localStorage.removeItem('tvtrac_active_import_job_id');
      }
    });
  },
});

export const { setUser, clearUser } = authSlice.actions;
export default authSlice.reducer;
