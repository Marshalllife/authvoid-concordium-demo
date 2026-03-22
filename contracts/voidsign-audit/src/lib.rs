#![cfg_attr(not(feature = "std"), no_std)]
use concordium_std::*;

// Plain counters — no state allocation needed, use simple Deserial
#[derive(Serial, Deserial, Clone)]
pub struct State {
    total_signatures: u64,
    total_consent_events: u64,
}

#[derive(Serialize, SchemaType)]
pub struct RecordSignatureParams {
    pub fingerprint_hash: [u8; 32],
    pub document_hash: [u8; 32],
    pub action: String,
}

#[derive(Serialize, SchemaType)]
pub struct RecordConsentParams {
    pub fingerprint_hash: [u8; 32],
    pub consent_type: String,
    pub granted: bool,
}

#[derive(Serialize, SchemaType)]
pub struct SignatureRecordedEvent {
    pub fingerprint_hash: [u8; 32],
    pub document_hash: [u8; 32],
    pub action: String,
    pub timestamp: Timestamp,
}

#[derive(Serialize, SchemaType)]
pub struct ConsentRecordedEvent {
    pub fingerprint_hash: [u8; 32],
    pub consent_type: String,
    pub granted: bool,
    pub timestamp: Timestamp,
}

#[derive(Debug, Reject, SchemaType)]
pub enum Error {
    #[from(ParseError)]
    ParseError,
    Unauthorized,
    #[from(LogError)]
    LogError,
}

#[init(contract = "voidsign_audit")]
fn init(_ctx: &InitContext, _state_builder: &mut StateBuilder) -> InitResult<State> {
    Ok(State {
        total_signatures: 0,
        total_consent_events: 0,
    })
}

#[receive(
    contract = "voidsign_audit",
    name = "recordSignature",
    parameter = "RecordSignatureParams",
    error = "Error",
    mutable,
    enable_logger
)]
fn record_signature(
    ctx: &ReceiveContext,
    host: &mut Host<State>,
    logger: &mut impl HasLogger,
) -> Result<(), Error> {
    ensure!(
        ctx.sender() == Address::Account(ctx.owner()),
        Error::Unauthorized
    );

    let params: RecordSignatureParams = ctx.parameter_cursor().get()?;
    let now = ctx.metadata().slot_time();

    host.state_mut().total_signatures += 1;

    logger.log(&SignatureRecordedEvent {
        fingerprint_hash: params.fingerprint_hash,
        document_hash: params.document_hash,
        action: params.action,
        timestamp: now,
    })?;

    Ok(())
}

#[receive(
    contract = "voidsign_audit",
    name = "recordConsent",
    parameter = "RecordConsentParams",
    error = "Error",
    mutable,
    enable_logger
)]
fn record_consent(
    ctx: &ReceiveContext,
    host: &mut Host<State>,
    logger: &mut impl HasLogger,
) -> Result<(), Error> {
    ensure!(
        ctx.sender() == Address::Account(ctx.owner()),
        Error::Unauthorized
    );

    let params: RecordConsentParams = ctx.parameter_cursor().get()?;
    let now = ctx.metadata().slot_time();

    host.state_mut().total_consent_events += 1;

    logger.log(&ConsentRecordedEvent {
        fingerprint_hash: params.fingerprint_hash,
        consent_type: params.consent_type,
        granted: params.granted,
        timestamp: now,
    })?;

    Ok(())
}

#[receive(
    contract = "voidsign_audit",
    name = "totalSignatures",
    return_value = "u64"
)]
fn total_signatures(
    _ctx: &ReceiveContext,
    host: &Host<State>,
) -> ReceiveResult<u64> {
    Ok(host.state().total_signatures)
}

#[receive(
    contract = "voidsign_audit",
    name = "totalConsentEvents",
    return_value = "u64"
)]
fn total_consent_events(
    _ctx: &ReceiveContext,
    host: &Host<State>,
) -> ReceiveResult<u64> {
    Ok(host.state().total_consent_events)
}
