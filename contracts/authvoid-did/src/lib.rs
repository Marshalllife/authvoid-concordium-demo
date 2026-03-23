#![no_std]
use concordium_std::*;

#[derive(Serialize, SchemaType, Clone)]
pub struct Identity {
    pub did: String,
    pub display_name: String,
    pub registered_at: Timestamp,
}

#[derive(Serial, DeserialWithState)]
#[concordium(state_parameter = "S")]
pub struct State<S: HasStateApi> {
    identities: StateMap<[u8; 32], Identity, S>,
    total_dids: u64,
}

#[derive(Serialize, SchemaType)]
pub struct RegisterDIDParams {
    pub fingerprint_hash: [u8; 32],
    pub display_name: String,
}

#[derive(Serialize, SchemaType)]
pub struct GetIdentityParams {
    pub fingerprint_hash: [u8; 32],
}

#[derive(Serialize, SchemaType)]
pub struct IdentityView {
    pub did: String,
    pub display_name: String,
    pub registered_at: Timestamp,
}

#[derive(Serialize, SchemaType)]
pub struct DIDRegisteredEvent {
    pub fingerprint_hash: [u8; 32],
    pub did: String,
    pub display_name: String,
    pub timestamp: Timestamp,
}

#[derive(Debug, Reject, Serial, SchemaType)]
pub enum Error {
    #[from(ParseError)]
    ParseError,
    AlreadyRegistered,
    NotFound,
    Unauthorized,
    #[from(LogError)]
    LogError,
}

fn bytes_to_hex(bytes: &[u8; 32]) -> String {
    const HEX: &[u8] = b"0123456789abcdef";
    let mut s = String::with_capacity(64);
    for &b in bytes.iter() {
        s.push(HEX[(b >> 4) as usize] as char);
        s.push(HEX[(b & 0xf) as usize] as char);
    }
    s
}

#[init(contract = "authvoid_did", event = "DIDRegisteredEvent")]
fn init(_ctx: &InitContext, state_builder: &mut StateBuilder) -> InitResult<State<StateApi>> {
    Ok(State {
        identities: state_builder.new_map(),
        total_dids: 0,
    })
}

#[receive(
    contract = "authvoid_did",
    name = "registerDID",
    parameter = "RegisterDIDParams",
    error = "Error",
    return_value = "String",
    mutable,
    enable_logger
)]
fn register_did(
    ctx: &ReceiveContext,
    host: &mut Host<State<StateApi>>,
    logger: &mut impl HasLogger,
) -> Result<String, Error> {
    ensure!(
        ctx.sender() == Address::Account(ctx.owner()),
        Error::Unauthorized
    );

    let params: RegisterDIDParams = ctx.parameter_cursor().get()?;

    ensure!(
        host.state().identities.get(&params.fingerprint_hash).is_none(),
        Error::AlreadyRegistered
    );

    let now = ctx.metadata().slot_time();
    let did = concordium_std::String::from("did:authvoid:concordium:")
        + &bytes_to_hex(&params.fingerprint_hash);

    let _ = host.state_mut().identities.insert(
        params.fingerprint_hash,
        Identity {
            did: did.clone(),
            display_name: params.display_name.clone(),
            registered_at: now,
        },
    );
    host.state_mut().total_dids += 1;

    logger.log(&DIDRegisteredEvent {
        fingerprint_hash: params.fingerprint_hash,
        did: did.clone(),
        display_name: params.display_name,
        timestamp: now,
    })?;

    Ok(did)
}

#[receive(
    contract = "authvoid_did",
    name = "getIdentity",
    parameter = "GetIdentityParams",
    error = "Error",
    return_value = "IdentityView"
)]
fn get_identity(
    ctx: &ReceiveContext,
    host: &Host<State<StateApi>>,
) -> Result<IdentityView, Error> {
    let params: GetIdentityParams = ctx.parameter_cursor().get()?;

    let identity = host
        .state()
        .identities
        .get(&params.fingerprint_hash)
        .ok_or(Error::NotFound)?;

    Ok(IdentityView {
        did: identity.did.clone(),
        display_name: identity.display_name.clone(),
        registered_at: identity.registered_at,
    })
}

#[receive(
    contract = "authvoid_did",
    name = "totalDIDs",
    return_value = "u64"
)]
fn total_dids(
    _ctx: &ReceiveContext,
    host: &Host<State<StateApi>>,
) -> ReceiveResult<u64> {
    Ok(host.state().total_dids)
}
