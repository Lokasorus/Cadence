# Curriculum

One item per planned chapter. See CONTENT_PROGRESS.md for current coverage.

## CS core

### Operating systems

- OS roles and types
- Kernel and system calls
- User mode and kernel mode
- Processes and threads
- Process control block
- Process states and context switches
- CPU scheduling
- FCFS
- SJF and SRTF
- Round robin and preemption
- Priority scheduling
- Multilevel queue
- Multilevel feedback queue
- Interprocess communication
- Races and critical sections
- Mutexes
- Semaphores
- Monitors
- Producer-consumer
- Readers-writers
- Dining philosophers
- Deadlocks
- Banker's algorithm
- Starvation and aging
- Memory management
- Paging
- Segmentation
- Virtual memory
- Demand paging
- Page replacement
- Thrashing
- TLB
- File systems
- Disk scheduling
- Linux

### DBMS

- DBMS and RDBMS
- Architecture and data models
- ER models
- Keys
- Constraints
- Relational algebra
- Functional dependencies
- Attribute closure
- Normalization
- 1NF to 3NF
- BCNF
- 4NF and 5NF
- Denormalization
- SQL fundamentals
- Joins
- Subqueries
- Correlated subqueries
- Aggregates
- Window functions and tied scores
- CTEs
- Views
- Stored procedures
- Triggers
- Indexes
- Transactions and ACID
- Concurrency control
- Serializability
- Locking
- Recovery
- Query optimization
- NoSQL

### Networks

- Network fundamentals
- Topologies
- OSI
- TCP/IP
- Physical layer
- Data link layer
- Network layer
- Transport layer
- Application layer
- Ethernet and MAC
- IP addressing
- IPv4 and IPv6
- Subnetting and CIDR
- ARP
- DHCP
- DNS
- NAT
- Routing
- Switching
- TCP
- UDP
- Three-way handshake
- Connection termination
- Flow control
- Congestion control
- HTTP and HTTPS
- TLS
- FTP
- SMTP
- POP3 and IMAP
- WebSockets
- Firewalls
- Proxies
- VPN
- Browser URL lifecycle

### OOP

- Four pillars
- Constructors and destructors
- Inheritance types
- Polymorphism
- Abstraction and interfaces
- Virtual functions
- Abstract classes
- Friends and statics
- Operators and overrides
- Diamond problem
- Copy constructors
- Memory and garbage collection
- Exceptions
- Interview scenarios

### Computer architecture

- Organization and CPU
- Memory hierarchy
- Caches
- Instruction cycle
- Pipelining
- Compiler fundamentals
- Programming languages
- Data structures and algorithms
- Time and space complexity
- Software engineering
- SDLC
- Git and GitHub
- Linux shell
- Testing
- Design principles
- Concurrency and parallelism

## Low-level design

### Object model

- Classes and objects
- Access modifiers
- Encapsulation
- Abstraction
- Inheritance
- Static and dynamic polymorphism
- Constructors and destructors
- Interfaces and abstract classes
- Static members
- Virtual functions
- Overload and override
- Association
- Aggregation
- Composition
- Dependency
- Object relationships
- Memory management
- Shallow and deep copy

### Principles

- Single responsibility
- Open-closed
- Liskov substitution
- Interface segregation
- Dependency inversion
- DRY
- KISS
- YAGNI
- Separation of concerns
- Composition over inheritance
- Dependency injection
- Coupling and cohesion
- Law of Demeter
- Code smells
- Refactoring

### UML

- Class
- Object
- Sequence
- Use case
- Activity
- State
- Component
- Relations and multiplicity

### Design patterns

- Singleton
- Factory Method
- Abstract Factory
- Builder
- Prototype
- Adapter
- Bridge
- Composite
- Decorator
- Facade
- Flyweight
- Proxy
- Strategy · choosing the next revision task
- Observer
- Command
- State
- Template Method
- Chain of Responsibility
- Iterator
- Mediator
- Memento
- Visitor
- Interpreter

### Machine coding

- Parking lot
- Elevator
- Library
- Vending machine
- ATM
- Snakes and ladders
- Tic-tac-toe
- Chess
- Splitwise
- BookMyShow
- Food delivery
- Ride booking
- Hotel
- Inventory
- Shopping cart
- E-commerce
- Logging
- Notifications
- File system
- LRU cache
- LFU cache
- Rate limiter
- Scheduler
- Meeting room booking
- URL shortener
- Payment processing
- Social media
- Music streaming
- Car rental
- Pub/sub

## High-level design

### Fundamentals

- Design process
- Client-server
- Monoliths
- Microservices
- Distributed systems
- Scaling horizontally and vertically
- Scalability
- Availability
- Reliability
- Maintainability
- Fault tolerance
- Latency
- Throughput
- Bandwidth
- Performance metrics
- Capacity estimates
- Back-of-envelope calculations
- SLA SLO SLI

### Communication

- HTTP and HTTPS
- HTTP versions
- TCP and UDP
- DNS
- REST
- GraphQL
- gRPC
- WebSockets
- Long polling
- Server-sent events
- Reverse proxies
- Forward proxies
- API gateways
- Load balancers
- Balancing algorithms
- CDNs

### Databases

- SQL versus NoSQL
- Relational
- Document
- Key-value
- Wide column
- Graph
- Time series
- Indexes
- B-trees and B+ trees
- Replication
- Partitioning
- Sharding
- Consistent hashing
- Federation
- ACID
- BASE
- Transactions
- Isolation
- CAP
- PACELC
- Consistency models
- Distributed transactions
- Two-phase commit
- Saga
- Write-ahead logging
- LSM
- Connection pooling

### Caching

- Local caching
- Redis
- Memcached
- Cache-aside
- Read-through
- Write-through
- Write-behind
- Invalidation
- Eviction
- Stampede
- Penetration
- Avalanche
- Distributed caching

### Messaging

- Queues
- Kafka
- RabbitMQ
- Pub/sub
- Event-driven systems
- Event sourcing
- CQRS
- Delivery guarantees
- Dead letters
- Backpressure
- Stream processing
- Batch processing
- Transactional outbox

### Distributed systems

- Consensus
- Leader election
- Raft
- Paxos
- Distributed locks
- Coordination
- Logical clocks
- Vector clocks
- Gossip
- Quorum
- Heartbeats
- Failure detection
- Service discovery
- Circuit breaker
- Idempotent APIs and ambiguous retries
- Exponential backoff
- Bulkheads
- Replication
- Conflict resolution
- Multi-region systems

### Production

- Authentication and authorization
- OAuth 2
- OpenID Connect
- JWT
- Sessions
- Rate limits
- Secure APIs
- Encryption fundamentals
- Secrets
- Logging
- Monitoring
- Tracing
- Observability
- Docker
- Kubernetes
- CI/CD
- Cloud
- Serverless
- Disaster recovery
- Backups
- Blue-green
- Canary
- Cost

### Case studies

- URL shortener
- WhatsApp
- Instagram
- YouTube
- Netflix
- Twitter
- Facebook news feed
- Uber
- Google Maps
- Google Drive
- Dropbox
- Google Docs
- Amazon
- Flipkart
- Swiggy and Zomato
- BookMyShow
- Spotify
- Discord
- Zoom
- Gmail
- Search engine
- Web crawler
- Notifications
- Distributed cache
- Distributed rate limiter
- Distributed job scheduler
- Payments
- Stock exchange
- AI assistant
- Large-scale RAG
- Vector search

## Generative AI

### Mathematics

- Linear algebra
- Vectors and matrices
- Dot product
- Cosine similarity
- Probability
- Statistics
- Calculus
- Gradients
- Gradient descent
- Loss functions
- Softmax
- Cross entropy

### ML

- AI and machine learning
- Deep learning
- Supervised learning
- Unsupervised learning
- Reinforcement learning
- Training and inference
- Overfitting and underfitting
- Bias and variance
- Neural networks
- Activation functions
- Backpropagation
- Optimizers

### NLP

- NLP basics
- Cleaning
- Tokenization
- BPE
- Embeddings
- Word2Vec
- GloVe
- Contextual embeddings
- RNN
- LSTM
- GRU
- Attention
- Causal self-attention from first principles
- Multi-head attention
- Position encoding
- Transformers
- Encoders and decoders
- BERT
- GPT
- Decoder-only
- Mixture of experts

### LLMs

- Architecture
- Pretraining
- Instruction tuning
- SFT
- RLHF
- DPO
- Context windows
- Tokens
- Temperature
- Top-k and top-p
- Sampling
- Hallucinations
- Reasoning models
- Structured outputs
- Function calling
- Multimodal models
- Selection and evaluation

### Prompting

- Zero shot
- Few shot
- Role prompting
- Task decomposition
- Templates
- Context engineering
- Chaining
- Structured output
- Evaluation
- Versioning
- Defensive prompt injection mitigation

### Vector search

- Embedding models
- Semantic search
- Vector representation
- Similarity metrics
- Nearest neighbors
- Approximate neighbors
- HNSW
- IVF
- FAISS
- Chroma
- Qdrant
- Pinecone
- Weaviate
- pgvector
- Hybrid search
- Metadata filters
- Reranking

### RAG

- Architecture
- Loading
- Cleaning
- Chunking
- Embedding
- Storage
- Retrieval
- Context construction
- Answer generation
- Citations
- Query transformation
- Multi-query
- Hybrid
- Advanced RAG
- Graph RAG
- Multimodal RAG
- Agentic RAG
- Corrective RAG
- Evaluation
- RAGAS
- Production

### Optimization

- Full tuning
- PEFT
- LoRA
- QLoRA
- Quantization
- Distillation
- Pruning
- KV cache
- Continuous batching
- Inference
- vLLM
- Local deployment
- Ollama

### Production

- APIs
- Streaming
- Structured outputs
- Routing
- Fallbacks
- Semantic caching
- Rate limits
- Tokens
- Cost
- Evaluation
- Observability
- Guardrails
- Privacy
- Responsible AI
- Deployment
- Docker
- FastAPI
- LLMOps

### Projects

- Chatbot
- PDF Q&A
- Knowledge base
- Semantic search
- Research papers
- Resume analyzer
- Coding assistant
- Multimodal documents
- Production RAG
- Fine-tuned assistant

## Agentic AI

### Foundations

- Agents
- LLMs versus agents
- Generative versus agentic
- Workflows
- Autonomy
- Architecture
- Perception
- Planning
- Decision making
- Action
- Observation
- Feedback
- Execution loop

### Tools

- Function calling
- Tool definitions
- JSON Schema
- Selection
- Execution
- Parallel calls
- Sequential calls
- Errors
- Retries
- Timeouts
- Permissions
- Human approval
- Sandboxing

### Patterns

- ReAct
- Plan and execute
- Reflection
- Self-correction
- Routing
- Prompt chaining
- Parallelization
- Orchestrator-worker
- Evaluator-optimizer
- Supervisor
- Hierarchy
- Collaboration
- Human in the loop
- Agentic RAG

### Memory

- Short term
- Long term
- Working
- Episodic
- Semantic
- Procedural
- History
- Summarization
- Vector memory
- State management
- Persistence
- Context engineering
- Retrieval

### Frameworks

- LangChain
- LangGraph
- OpenAI Agents SDK
- CrewAI
- AutoGen
- Google ADK
- PydanticAI
- LlamaIndex

### LangGraph

- State
- Nodes
- Edges
- Conditional edges
- StateGraph
- Reducers
- Cycles
- Tool nodes
- Checkpoints, approval and safe resumption
- Persistence
- Interrupts
- Human approval
- Subgraphs
- Streaming
- Durable execution
- Multi-agent workflows

### MCP

- Fundamentals
- Motivation
- Architecture
- Hosts
- Clients
- Servers
- Tools
- Resources
- Prompts
- Transports
- STDIO
- Streamable HTTP
- Authentication
- Authorization
- Server implementation
- Client implementation
- Connecting agents
- Security
- Production

### Multi-agent

- Communication
- Delegation
- Distribution
- Shared state
- Shared memory
- Coordination
- Supervisors
- Workers
- Research
- Planning
- Evaluation
- Conflict resolution
- A2A
- Evaluation across agents

### Production

- Reliability
- Determinism
- Guardrails
- Permission boundaries
- Approval gates
- Defensive prompt injection mitigation
- Evaluation
- Tool call evaluation
- Tracing
- LangSmith
- OpenTelemetry
- Cost
- Iteration limits
- Loop prevention
- Failure recovery
- Durable execution
- Idempotency
- Deployment and scaling

### Projects

- Personal productivity
- Research assistant
- Multi-agent research
- Study planner
- Customer support
- Calendar assistant
- Document processing
- Read-only SQL
- Code review
- Agentic RAG
- MCP assistant
- Software development workflow
- Agent platform

## MERN full stack

### Web and frontend foundations

- From a URL to a rendered page
- Semantic HTML and landmarks
- Forms labels and native validation
- Accessible keyboard navigation
- CSS cascade and specificity
- Box model and sizing
- Flexbox layouts
- Grid layouts
- Responsive layouts and media queries
- Build an accessible reading list

### JavaScript fundamentals

- Values types and coercion
- Scope hoisting and the temporal dead zone
- Closures and private state
- Functions callbacks and this
- Prototypes and classes
- Arrays objects and transformations
- References and immutable updates
- Maps sets and iteration
- Modules and dependency boundaries
- Build a task filtering engine

### Browser programming

- Event loop tasks and microtasks
- Promises and async control flow
- DOM updates and event delegation
- HTTP requests with Fetch
- Cancellation timeouts and stale responses
- Origins cookies and CORS
- Storage lifecycle and IndexedDB
- Rendering layout and paint
- Profiling web performance
- Build a searchable offline catalogue

### TypeScript and tooling

- Type inference and annotations
- Unions and narrowing
- Interfaces and structural typing
- Generic functions and constraints
- Discriminated unions for UI state
- Runtime validation of external data
- Strict compiler settings
- Package managers and lockfiles
- Vite builds and environment variables
- Build a typed API client

### React fundamentals

- Components JSX and props
- Rendering lists and stable keys
- Events and state snapshots
- Batching and functional updates
- Controlled inputs and forms
- State placement and derived data
- Effects and cleanup
- Refs and DOM integration
- Custom hooks
- Build a study timer with cleanup

### Advanced React

- Reducers and context
- Routing layouts and nested views
- Search parameters and browser history
- Server state and query caching
- Optimistic updates and rollback
- Complex forms and accessible errors
- Error boundaries and loading states
- Code splitting and lazy loading
- Profiling memoization and large lists
- Build a revision dashboard

### Node.js backend

- Node runtime and module loading
- Event loop and worker pool
- Async error propagation
- Files and paths
- Buffers streams and backpressure
- HTTP server lifecycle
- Configuration and startup checks
- Worker threads for CPU work
- Graceful shutdown and cancellation
- Build a streaming CSV importer

### Express and API design

- Resources methods and status codes
- Routes and middleware order
- Request schemas and validation
- Consistent error responses
- Controllers services and repositories
- Cursor pagination and sorting
- Filtering and search endpoints
- Idempotent writes and conditional updates
- OpenAPI contracts and evolution
- Build a versioned notes API

### MongoDB and Mongoose

- BSON documents and identifiers
- Modeling access patterns
- Embedding versus references
- Schema validation and migrations
- Mongoose schemas and middleware
- Atomic updates and concurrency
- Compound indexes and explain plans
- Aggregation pipelines
- Sessions and transaction boundaries
- Build a searchable notes repository

### Identity and production backend

- Registration with established password libraries
- Sign in and session lifecycle
- Secure browser cookies and CSRF protection
- Token lifetimes and revocation
- Role and object authorization
- Account recovery with a test mailer
- Upload limits and object storage
- Rate limits and quotas
- Audit events and privacy
- Build a protected workspace API

### Full stack integration

- Connect React to Express
- Share schemas across boundaries
- Loading empty error and retry states
- Server validation in client forms
- Session restoration and logout
- Cache invalidation after writes
- Live updates with server sent events
- Background jobs and notifications
- Tracing requests across the stack
- Build a collaborative task inbox

### MERN testing and projects

- Unit testing domain logic
- React component and accessibility tests
- API tests with Supertest
- MongoDB integration tests
- Consumer and provider contract tests
- Playwright user journeys
- Concurrency regression tests
- Build a booking app with conflict handling
- Build an inventory and orders app
- Ship a local study planner from UI to database

## DevOps and testing

### Systems for developers

- Processes signals and exit status
- Files ownership and permissions
- Environment configuration
- Shell quoting pipes and exit codes
- Ports DNS and service discovery
- HTTP reverse proxies and TLS termination
- Resource usage and logs
- Git branches merge and rebase
- Release tags and versioning
- Diagnose a local service startup failure

### Docker

- Images layers and containers
- Dockerfile instructions and build context
- Build cache and dependency layers
- Multi-stage builds
- Non-root execution and permissions
- Ports and container networks
- Volumes and persistent data
- Health checks and shutdown
- Compose for frontend API and database
- Package the MERN planner with Docker

### Integration testing

- Unit integration contract and end-to-end boundaries
- Test fixtures and deterministic clocks
- Database isolation and cleanup
- Containerized dependencies with Testcontainers
- HTTP integration and mock servers
- Queues workers and eventual consistency
- Schema migrations and compatibility tests
- Browser tests in CI
- Flaky tests and parallel execution
- Build a repeatable integration suite

### Continuous integration

- CI events and workflow triggers
- Jobs steps and dependencies
- Build matrices and runtime versions
- Caching and artifact retention
- Protected configuration and minimal permissions
- Pull request quality checks
- Test reports and failure diagnostics
- Reproducible builds and artifact identity
- Build and check a container image
- Create a GitHub Actions pipeline for MERN

### Kubernetes essentials

- Cluster architecture and desired state
- Pods and container lifecycle
- Deployments and ReplicaSets
- Labels selectors and namespaces
- Services and cluster DNS
- Ingress and Gateway concepts
- ConfigMaps and secret references
- Startup readiness and liveness probes
- Resource requests and limits
- Run a local cluster deployment

### Kubernetes operations

- Persistent storage and claims
- StatefulSets and stable identity
- Jobs CronJobs and retry policies
- Service accounts and scoped access
- Network policies and service boundaries
- Autoscaling and metrics
- Scheduling affinity and disruption budgets
- Rolling updates and rollback
- Helm and Kustomize trade-offs
- Diagnose a failed rollout

### Continuous delivery and infrastructure

- Delivery versus deployment
- Environment promotion and gates
- Artifact registries and immutable versions
- Infrastructure as code with Terraform
- State review and drift detection
- GitOps reconciliation
- Compatible database changes
- Blue green deployments
- Canary analysis and rollback criteria
- Design a release pipeline with recovery

### Operations and reliability

- Structured logs and correlation IDs
- Metrics and percentiles
- Distributed traces with OpenTelemetry
- Service indicators and objectives
- Error budgets and actionable alerts
- Load tests and bottleneck analysis
- Backups and restore drills
- Incident response and postmortems
- Capacity planning and cloud cost
- Rehearse a planner outage and recovery

## Data analysis

### Analytical thinking

- From a business question to a decision
- Metric definitions and denominators
- Table grain and primary keys
- Event schemas and data dictionaries
- Sampling and selection bias
- Missing values and duplicates
- Outliers and measurement errors
- Time zones and reporting windows
- Data quality checks and reconciliation
- Audit a synthetic study activity dataset

### Excel and Google Sheets

- Clean imports and explicit data types
- Relative absolute and mixed references
- Conditional formulas and error handling
- SUMIFS and COUNTIFS
- Lookup joins with XLOOKUP
- Text date and time transformations
- Dynamic arrays and filtering
- Pivot tables and calculated fields
- Chart choice and misleading scales
- Build a refreshable weekly KPI workbook

### SQL for analysts

- Query order and filtering
- Safe aggregation and distinct counts
- Joins without double counting
- Anti joins and missing activity
- CTEs and staged transformations
- Window partitions and ranking
- LAG LEAD and rolling windows
- Date spines and zero activity days
- Query plans for analytical workloads
- Build a reusable weekly reporting query

### Python for analysts

- Notebooks scripts and reproducibility
- NumPy arrays and vectorization
- Loading CSV JSON and Parquet
- Pandas indexing and data types
- Missing data and nullable columns
- Merge cardinality and validation
- Grouping and reshaping
- Time series and resampling
- Plotting with Matplotlib and Seaborn
- Build an automated data cleaning report

### Statistics and experiments

- Mean median spread and percentiles
- Probability distributions and sampling
- Standard error and confidence intervals
- Hypothesis tests and interpretation
- Effect sizes and practical significance
- Power and minimum detectable effects
- Randomization and sample ratio checks
- Multiple testing and early stopping
- Correlation regression and confounding
- Analyze a controlled onboarding experiment

### Business intelligence

- Facts dimensions and star schemas
- Calendar tables and relationships
- Power Query transformations
- DAX measures and calculated columns
- Filter context and evaluation context
- Power BI drilldown and interactions
- Tableau dimensions measures and filters
- Dashboard layout accessibility and labels
- Refresh checks and row-level visibility
- Build an executive activity dashboard

### Product and business metrics

- Active users and engagement
- Conversion funnels and drop-offs
- Cohort retention and churn
- Sessionization from events
- Revenue margin and unit economics
- Customer lifetime value assumptions
- Acquisition and attribution limits
- Segmentation and mix shifts
- Seasonality trends and simple forecasts
- Investigate a drop in weekly usage

### Analytics portfolio

- Write an analysis brief and acceptance checks
- Build a reproducible extract and transform pipeline
- Design source to dashboard reconciliation
- Investigate a sales and returns dataset
- Build a customer retention case study
- Analyze an experiment with guardrails
- Model a support queue and staffing demand
- Present a dashboard to stakeholders
- Practice a timed SQL and insights interview
- Deliver a Cadence usage study with synthetic data

## Product management

### Product discovery and prioritization

- Product thinking for software engineers
- User segments and jobs to be done
- Interview guides and unbiased discovery
- From observations to problem statements
- Competitor analysis and alternatives
- Value propositions and product hypotheses
- Opportunity sizing with assumptions
- Prioritization with RICE and impact versus effort
- MVP boundaries and explicit non-goals
- Write a one-page study feature proposal

### Delivery and product decisions

- Write a product requirements document
- User stories and acceptance criteria
- Roadmaps dependencies and engineering trade-offs
- North star metrics and guardrails
- Event instrumentation and measurement plans
- Experiment design and decision thresholds
- Launch readiness and staged rollout
- Investigate a metric regression
- Run a stakeholder review and product retrospective
- Defend a build revise or stop decision
