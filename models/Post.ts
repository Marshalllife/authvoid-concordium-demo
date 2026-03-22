import mongoose, { Schema, Document } from 'mongoose'

export interface IComment {
  author: string
  content: string
  createdAt: Date
}

export interface IPost extends Document {
  title: string
  content: string
  author: string
  category: string
  likes: number
  saves: number
  comments: IComment[]
  createdAt: Date
}

const CommentSchema = new Schema<IComment>(
  {
    author: { type: String, required: true },
    content: { type: String, required: true },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
)

const PostSchema = new Schema<IPost>({
  title: { type: String, required: true },
  content: { type: String, required: true },
  author: { type: String, required: true },
  category: { type: String, required: true },
  likes: { type: Number, default: 0 },
  saves: { type: Number, default: 0 },
  comments: { type: [CommentSchema], default: [] },
  createdAt: { type: Date, default: Date.now },
})

export default mongoose.models.Post || mongoose.model<IPost>('Post', PostSchema)
