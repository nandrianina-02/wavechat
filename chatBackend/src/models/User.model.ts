import mongoose, { Document, Schema } from 'mongoose';

export interface IUser extends Document {
  username:      string;
  email:         string;
  password:      string;
  name:          string;
  avatar:        string;
  phone:         string;
  bio:           string;
  status:        string;
  statusMessage: string;
  isOnline:      boolean;
  lastSeen:      Date;
  createdAt:     Date;
}

const UserSchema = new Schema<IUser>(
  {
    username:      { type: String, required: true, unique: true, trim: true },
    email:         { type: String, required: true, unique: true, lowercase: true },
    password:      { type: String, required: true, minlength: 6 },
    name:          { type: String, default: '' },
    avatar:        { type: String, default: '' },
    phone:         { type: String, default: '' },
    bio:           { type: String, default: '' },
    status:        { type: String, default: 'online' },
    statusMessage: { type: String, default: '' },
    isOnline:      { type: Boolean, default: false },
    lastSeen:      { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export default mongoose.model<IUser>('User', UserSchema);