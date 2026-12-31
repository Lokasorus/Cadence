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
