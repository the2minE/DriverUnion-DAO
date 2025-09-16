(define-constant ERR-NOT-AUTHORIZED u100)
(define-constant ERR-INVALID-PROPOSAL u101)
(define-constant ERR-PROPOSAL-NOT-FOUND u102)
(define-constant ERR-ALREADY-VOTED u103)
(define-constant ERR-VOTING-CLOSED u104)
(define-constant ERR-INSUFFICIENT-STAKE u105)
(define-constant ERR-INVALID-TITLE u106)
(define-constant ERR-INVALID-DESCRIPTION u107)
(define-constant ERR-INVALID-WAGE-AMOUNT u108)
(define-constant ERR-INVALID-START-BLOCK u109)
(define-constant ERR-INVALID-DURATION u110)
(define-constant ERR-QUORUM-NOT-MET u111)
(define-constant ERR-PROPOSAL-EXPIRED u112)
(define-constant ERR-INVALID-STATUS u113)
(define-constant ERR-INVALID-VOTE u114)
(define-constant ERR-TOKEN-TRANSFER-FAILED u115)
(define-constant ERR-INVALID-TOKEN-CONTRACT u116)
(define-constant ERR-MAX-PROPOSALS-EXCEEDED u117)
(define-constant ERR-INVALID-QUORUM u118)
(define-constant ERR-INVALID-PENALTY u119)
(define-constant ERR-INVALID-UPDATED-PARAM u120)
(define-constant ERR-AUTHORITY-NOT-SET u121)
(define-constant ERR-INVALID-GROUP-ID u122)
(define-constant ERR-INVALID-POLICY-TYPE u123)
(define-constant ERR-INVALID-INTEREST-RATE u124)
(define-constant ERR-INVALID-GRACE-PERIOD u125)

(define-data-var proposal-counter uint u0)
(define-data-var min-stake uint u1000)
(define-data-var quorum-percent uint u60)
(define-data-var voting-duration uint u1440)
(define-data-var max-proposals uint u1000)
(define-data-var token-contract principal 'SP000000000000000000002Q6VF78.union-token)
(define-data-var authority principal tx-sender)

(define-map Proposals
  { proposal-id: uint }
  { creator: principal,
    title: (string-utf8 100),
    description: (string-utf8 500),
    wage-amount: uint,
    start-block: uint,
    end-block: uint,
    status: (string-ascii 20),
    votes-for: uint,
    votes-against: uint,
    stake-locked: uint,
    policy-type: (string-utf8 50),
    interest-rate: uint,
    grace-period: uint }
)

(define-map Votes
  { proposal-id: uint, voter: principal }
  { vote: bool, weight: uint }
)

(define-read-only (get-proposal (id uint))
  (map-get? Proposals { proposal-id: id })
)

(define-read-only (get-vote (id uint) (voter principal))
  (map-get? Votes { proposal-id: id, voter: voter })
)

(define-read-only (get-proposal-count)
  (ok (var-get proposal-counter))
)

(define-read-only (has-voted (id uint) (voter principal))
  (is-some (get-vote id voter))
)

(define-private (validate-title (title (string-utf8 100)))
  (if (and (> (len title) u0) (<= (len title) u100))
      (ok true)
      (err ERR-INVALID-TITLE))
)

(define-private (validate-description (desc (string-utf8 500)))
  (if (and (> (len desc) u0) (<= (len desc) u500))
      (ok true)
      (err ERR-INVALID-DESCRIPTION))
)

(define-private (validate-wage-amount (amount uint))
  (if (> amount u0)
      (ok true)
      (err ERR-INVALID-WAGE-AMOUNT))
)

(define-private (validate-start-block (start uint))
  (if (>= start block-height)
      (ok true)
      (err ERR-INVALID-START-BLOCK))
)

(define-private (validate-duration (dur uint))
  (if (> dur u0)
      (ok true)
      (err ERR-INVALID-DURATION))
)

(define-private (validate-quorum (q uint))
  (if (and (> q u0) (<= q u100))
      (ok true)
      (err ERR-INVALID-QUORUM))
)

(define-private (validate-policy-type (ptype (string-utf8 50)))
  (if (or (is-eq ptype u"wage") (is-eq ptype u"fee-share") (is-eq ptype u"subsidy"))
      (ok true)
      (err ERR-INVALID-POLICY-TYPE))
)

(define-private (validate-interest-rate (rate uint))
  (if (<= rate u20)
      (ok true)
      (err ERR-INVALID-INTEREST-RATE))
)

(define-private (validate-grace-period (period uint))
  (if (<= period u30)
      (ok true)
      (err ERR-INVALID-GRACE-PERIOD))
)

(define-private (validate-stake (stake uint))
  (if (>= stake (var-get min-stake))
      (ok true)
      (err ERR-INSUFFICIENT-STAKE))
)

(define-public (set-min-stake (new-stake uint))
  (begin
    (asserts! (is-eq tx-sender (var-get authority)) (err ERR-NOT-AUTHORIZED))
    (asserts! (> new-stake u0) (err ERR-INVALID-UPDATED-PARAM))
    (var-set min-stake new-stake)
    (ok true)
  )
)

(define-public (set-quorum-percent (new-quorum uint))
  (begin
    (asserts! (is-eq tx-sender (var-get authority)) (err ERR-NOT-AUTHORIZED))
    (try! (validate-quorum new-quorum))
    (var-set quorum-percent new-quorum)
    (ok true)
  )
)

(define-public (set-voting-duration (new-duration uint))
  (begin
    (asserts! (is-eq tx-sender (var-get authority)) (err ERR-NOT-AUTHORIZED))
    (try! (validate-duration new-duration))
    (var-set voting-duration new-duration)
    (ok true)
  )
)

(define-public (set-token-contract (new-contract principal))
  (begin
    (asserts! (is-eq tx-sender (var-get authority)) (err ERR-NOT-AUTHORIZED))
    (var-set token-contract new-contract)
    (ok true)
  )
)

(define-public (create-proposal
  (title (string-utf8 100))
  (description (string-utf8 500))
  (wage-amount uint)
  (stake uint)
  (policy-type (string-utf8 50))
  (interest-rate uint)
  (grace-period uint))
  (let ((id (+ (var-get proposal-counter) u1))
        (start block-height)
        (end (+ block-height (var-get voting-duration))))
    (asserts! (< (var-get proposal-counter) (var-get max-proposals)) (err ERR-MAX-PROPOSALS-EXCEEDED))
    (try! (validate-title title))
    (try! (validate-description description))
    (try! (validate-wage-amount wage-amount))
    (try! (validate-stake stake))
    (try! (validate-policy-type policy-type))
    (try! (validate-interest-rate interest-rate))
    (try! (validate-grace-period grace-period))
    (try! (contract-call? (var-get token-contract) transfer stake tx-sender (as-contract tx-sender) none))
    (map-set Proposals { proposal-id: id }
      { creator: tx-sender,
        title: title,
        description: description,
        wage-amount: wage-amount,
        start-block: start,
        end-block: end,
        status: "active",
        votes-for: u0,
        votes-against: u0,
        stake-locked: stake,
        policy-type: policy-type,
        interest-rate: interest-rate,
        grace-period: grace-period })
    (var-set proposal-counter id)
    (print { event: "proposal-created", id: id })
    (ok id)
  )
)

(define-public (vote-on-proposal (id uint) (vote bool) (weight uint))
  (let ((prop (unwrap! (get-proposal id) (err ERR-PROPOSAL-NOT-FOUND))))
    (asserts! (<= block-height (get end-block prop)) (err ERR-VOTING-CLOSED))
    (asserts! (not (has-voted id tx-sender)) (err ERR-ALREADY-VOTED))
    (asserts! (> weight u0) (err ERR-INVALID-VOTE))
    (try! (contract-call? (var-get token-contract) transfer weight tx-sender (as-contract tx-sender) none))
    (map-set Votes { proposal-id: id, voter: tx-sender } { vote: vote, weight: weight })
    (if vote
        (map-set Proposals { proposal-id: id }
          (merge prop { votes-for: (+ (get votes-for prop) weight) }))
        (map-set Proposals { proposal-id: id }
          (merge prop { votes-against: (+ (get votes-against prop) weight) })))
    (print { event: "vote-cast", id: id, voter: tx-sender, vote: vote })
    (ok true)
  )
)

(define-public (finalize-proposal (id uint))
  (let ((prop (unwrap! (get-proposal id) (err ERR-PROPOSAL-NOT-FOUND)))
        (total-votes (+ (get votes-for prop) (get votes-against prop))))
    (asserts! (> block-height (get end-block prop)) (err ERR-PROPOSAL-EXPIRED))
    (asserts! (is-eq (get status prop) "active") (err ERR-INVALID-STATUS))
    (let ((quorum-met (>= (* total-votes (var-get quorum-percent)) (* total-votes u100))))
      (asserts! quorum-met (err ERR-QUORUM-NOT-MET))
      (let ((passed (> (get votes-for prop) (get votes-against prop))))
        (map-set Proposals { proposal-id: id }
          (merge prop { status: (if passed "passed" "rejected") }))
        (if passed
            (try! (as-contract (contract-call? (var-get token-contract) transfer (get stake-locked prop) tx-sender (get creator prop) none)))
            (ok true))
        (print { event: "proposal-finalized", id: id, status: (get status prop) })
        (ok passed)
      )
    )
  )
)