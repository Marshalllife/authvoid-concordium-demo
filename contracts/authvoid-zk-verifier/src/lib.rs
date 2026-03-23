#![no_std]
use concordium_std::*;

#[derive(Serialize, SchemaType, Clone)]
pub struct Commitment {
    pub value: [u8; 32],
    pub committed_at: Timestamp,
}

#[derive(Serialize, SchemaType, Clone, PartialEq, Eq)]
pub struct CommitmentKey {
    pub fingerprint_hash: [u8; 32],
    pub attribute_type: String,
}

#[derive(Serial, DeserialWithState)]
#[concordium(state_parameter = "S")]
pub struct State<S: HasStateApi> {
    commitments: StateMap<CommitmentKey, Commitment, S>,
    total_commitments: u64,
}

#[derive(Serialize, SchemaType)]
pub struct CommitAttributeParams {
    pub fingerprint_hash: [u8; 32],
    pub attribute_type: String,
    pub commitment: [u8; 32],
}

#[derive(Serialize, SchemaType)]
pub struct VerifyAttributeParams {
    pub fingerprint_hash: [u8; 32],
    pub attribute_type: String,
    pub computed_commitment: [u8; 32],
}

#[derive(Serialize, SchemaType)]
pub struct GetCommitmentParams {
    pub fingerprint_hash: [u8; 32],
    pub attribute_type: String,
}

#[derive(Serialize, SchemaType)]
pub struct CommitmentView {
    pub value: [u8; 32],
    pub committed_at: Timestamp,
    pub exists: bool,
}

#[derive(Serialize, SchemaType)]
pub struct AttributeCommittedEvent {
    pub fingerprint_hash: [u8; 32],
    pub attribute_type: String,
    pub commitment: [u8; 32],
    pub timestamp: Timestamp,
}

#[derive(Debug, Reject, Serial, SchemaType)]
pub enum Error {
    #[from(ParseError)]
    ParseError,
    NotFound,
    Unauthorized,
    #[from(LogError)]
    LogError,
}

#[init(contract = "authvoid_zk_verifier", event = "AttributeCommittedEvent")]
fn init(_ctx: &InitContext, state_builder: &mut StateBuilder) -> InitResult<State<StateApi>> {
    Ok(State {
        commitments: state_builder.new_map(),
        total_commitments: 0,
    })
}

#[receive(
    contract = "authvoid_zk_verifier",
    name = "commitAttribute",
    parameter = "CommitAttributeParams",
    error = "Error",
    return_value = "bool",
    mutable,
    enable_logger
)]
fn commit_attribute(
    ctx: &ReceiveContext,
    host: &mut Host<State<StateApi>>,
    logger: &mut impl HasLogger,
) -> Result<bool, Error> {
    ensure!(
        ctx.sender() == Address::Account(ctx.owner()),
        Error::Unauthorized
    );

    let params: CommitAttributeParams = ctx.parameter_cursor().get()?;
    let now = ctx.metadata().slot_time();

    let key = CommitmentKey {
        fingerprint_hash: params.fingerprint_hash,
        attribute_type: params.attribute_type.clone(),
    };

    let is_new = host.state().commitments.get(&key).is_none();
    let _ = host.state_mut().commitments.insert(
        key,
        Commitment {
            value: params.commitment,
            committed_at: now,
        },
    );
    if is_new {
        host.state_mut().total_commitments += 1;
    }

    logger.log(&AttributeCommittedEvent {
        fingerprint_hash: params.fingerprint_hash,
        attribute_type: params.attribute_type,
        commitment: params.commitment,
        timestamp: now,
    })?;

    Ok(is_new)
}

#[receive(
    contract = "authvoid_zk_verifier",
    name = "verifyAttribute",
    parameter = "VerifyAttributeParams",
    error = "Error",
    return_value = "bool"
)]
fn verify_attribute(
    ctx: &ReceiveContext,
    host: &Host<State<StateApi>>,
) -> Result<bool, Error> {
    let params: VerifyAttributeParams = ctx.parameter_cursor().get()?;

    let key = CommitmentKey {
        fingerprint_hash: params.fingerprint_hash,
        attribute_type: params.attribute_type,
    };

    let stored = host.state().commitments.get(&key).ok_or(Error::NotFound)?;
    Ok(stored.value == params.computed_commitment)
}

#[receive(
    contract = "authvoid_zk_verifier",
    name = "getCommitment",
    parameter = "GetCommitmentParams",
    error = "Error",
    return_value = "CommitmentView"
)]
fn get_commitment(
    ctx: &ReceiveContext,
    host: &Host<State<StateApi>>,
) -> Result<CommitmentView, Error> {
    let params: GetCommitmentParams = ctx.parameter_cursor().get()?;

    let key = CommitmentKey {
        fingerprint_hash: params.fingerprint_hash,
        attribute_type: params.attribute_type,
    };

    match host.state().commitments.get(&key) {
        Some(c) => Ok(CommitmentView {
            value: c.value,
            committed_at: c.committed_at,
            exists: true,
        }),
        None => Ok(CommitmentView {
            value: [0u8; 32],
            committed_at: Timestamp::from_timestamp_millis(0),
            exists: false,
        }),
    }
}

#[receive(
    contract = "authvoid_zk_verifier",
    name = "totalCommitments",
    return_value = "u64"
)]
fn total_commitments(
    _ctx: &ReceiveContext,
    host: &Host<State<StateApi>>,
) -> ReceiveResult<u64> {
    Ok(host.state().total_commitments)
}
