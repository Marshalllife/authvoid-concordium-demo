import mongoose, { Schema, Document } from 'mongoose'

export interface IVoidSignEvent extends Document {
  visitorId: mongoose.Types.ObjectId
  displayName: string
  fingerprintHash: string
  documentId: string
  documentTitle: string
  documentHash: string
  action: string
  txHash: string
  ccdScanLink: string
  signedAt: Date
}

const VoidSignEventSchema = new Schema<IVoidSignEvent>({
  visitorId: { type: Schema.Types.ObjectId, ref: 'Visitor', required: true, index: true },
  displayName: { type: String, required: true },
  fingerprintHash: { type: String, required: true },
  documentId: { type: String, required: true },
  documentTitle: { type: String, required: true },
  documentHash: { type: String, required: true },
  action: { type: String, required: true },
  txHash: { type: String, required: true },
  ccdScanLink: { type: String, required: true },
  signedAt: { type: Date, default: Date.now },
})

export default mongoose.models.VoidSignEvent || mongoose.model<IVoidSignEvent>('VoidSignEvent', VoidSignEventSchema)
