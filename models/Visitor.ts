import mongoose, { Schema, Document } from 'mongoose'

export interface IActivity {
  action: string
  itemType: string
  itemId?: string
  metadata?: Record<string, unknown>
  timestamp: Date
}

export interface IZKCommitment {
  attributeType: string
  commitment: string
  txHash: string
  committedAt: Date
}

export interface IConsent {
  analytics: boolean
  personalization: boolean
  marketing: boolean
  grantedAt?: Date
  consentTxHash?: string
}

export interface IVisitor extends Document {
  fingerprint: string
  displayName: string
  did: string
  didTxHash: string
  sessionCount: number
  firstSeen: Date
  lastSeen: Date
  consent: IConsent
  activities: IActivity[]
  zkCommitments: IZKCommitment[]
  voidSigned: boolean
  voidSignTxHash?: string
}

const ActivitySchema = new Schema<IActivity>(
  {
    action: { type: String, required: true },
    itemType: { type: String, required: true },
    itemId: String,
    metadata: Schema.Types.Mixed,
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
)

const ZKCommitmentSchema = new Schema<IZKCommitment>(
  {
    attributeType: { type: String, required: true },
    commitment: { type: String, required: true },
    txHash: { type: String, required: true },
    committedAt: { type: Date, default: Date.now },
  },
  { _id: false }
)

const ConsentSchema = new Schema<IConsent>(
  {
    analytics: { type: Boolean, default: true },
    personalization: { type: Boolean, default: true },
    marketing: { type: Boolean, default: false },
    grantedAt: Date,
    consentTxHash: String,
  },
  { _id: false }
)

const VisitorSchema = new Schema<IVisitor>({
  fingerprint: { type: String, required: true, unique: true, index: true },
  displayName: { type: String, required: true },
  did: { type: String, required: true },
  didTxHash: { type: String, required: true },
  sessionCount: { type: Number, default: 1 },
  firstSeen: { type: Date, default: Date.now },
  lastSeen: { type: Date, default: Date.now },
  consent: { type: ConsentSchema, default: () => ({ analytics: true, personalization: true, marketing: false }) },
  activities: { type: [ActivitySchema], default: [] },
  zkCommitments: { type: [ZKCommitmentSchema], default: [] },
  voidSigned: { type: Boolean, default: false },
  voidSignTxHash: String,
})

export default mongoose.models.Visitor || mongoose.model<IVisitor>('Visitor', VisitorSchema)
