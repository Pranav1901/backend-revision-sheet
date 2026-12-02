// AWS — core services through a backend engineer's eyes, plus Cloud Practitioner facts
// Same card format as java.js. Wrap code words in `backticks` inside text.
// Optional `tip` field: a real-work tip, shown as "At work".

export default {
  id: "aws",
  name: "AWS",
  cards: [
    {
      id: "a-global", p: 1,
      title: "Global infrastructure: regions, AZs, edge locations",
      line: "A region is a geographic area with several Availability Zones — separate data centres with their own power and networking. Spreading across AZs is how you survive a data-centre failure.",
      pts: [
        "Region: an independent area like `ap-south-1` (Mumbai). Pick by latency to users, data residency rules, service availability and price.",
        "Availability Zone: one or more data centres in a region, isolated from the others but linked by fast private networking.",
        "Edge locations: hundreds of sites used by CloudFront, Route 53 and Global Accelerator to serve users nearby.",
        "Local Zones put compute and storage close to big cities; Wavelength Zones sit inside 5G networks for ultra-low latency.",
        "Global services: IAM, Route 53, CloudFront and (for CloudFront) WAF. Most others are regional.",
        "Three ways to use AWS: the Management Console, the CLI, and the SDKs (like the AWS SDK for Java v2)."
      ],
      ask: [
        ["What is the difference between a region and an Availability Zone?", "A region is a separate geographic area, like Mumbai or Frankfurt, made up of several Availability Zones. An AZ is one or more data centres with independent power, cooling and networking, connected to the other AZs in the region by low-latency links. You deploy across AZs for high availability and across regions for disaster recovery or global users."],
        ["How do you make an application highly available on AWS?", "Run at least two instances or tasks in different AZs behind a load balancer, with Auto Scaling replacing failed ones. Use managed databases with Multi-AZ, like RDS Multi-AZ or Aurora, and store files in S3, which is spread across AZs automatically. For disaster recovery, add backups or replication to a second region."],
        ["How do you choose a region?", "By latency to your users, legal and data-residency requirements (some banking data must stay in the country), whether the services you need are available there, and price, which differs between regions."]
      ],
      follow: [
        ["What are Local Zones and Wavelength?", "Local Zones extend a region with compute and storage closer to a large city, for single-digit-millisecond latency. Wavelength Zones put AWS compute inside telecom 5G networks, for mobile apps that need ultra-low latency. Both are niche; most apps just use regions and CloudFront."]
      ],
      gotcha: "Running everything in one AZ isn't highly available, even with many instances — one AZ outage takes it all down."
    },
    {
      id: "a-compute", p: 1,
      title: "Compute: EC2 vs Lambda vs ECS/EKS/Fargate vs Beanstalk",
      line: "EC2 gives you virtual servers you manage. Lambda runs functions with no servers. ECS and EKS run containers, on EC2 or on serverless Fargate. Beanstalk deploys an app onto EC2 for you.",
      pts: [
        "EC2: full control of the OS — you patch, scale and manage it (IaaS).",
        "Lambda: runs code on events (API Gateway, SQS, S3, EventBridge). Max 15 minutes per call; pay per request and duration.",
        "ECS: AWS's own container orchestrator. EKS: managed Kubernetes. Both run tasks or pods on EC2 nodes or on Fargate.",
        "Fargate: serverless containers — no nodes to manage; you pay for the CPU and memory of each task.",
        "Elastic Beanstalk: upload a Java or Node app; it creates the EC2, load balancer and Auto Scaling for you (PaaS).",
        "ECR stores the Docker images that ECS, EKS and Lambda pull."
      ],
      ask: [
        ["EC2 vs Lambda — when would you use each?", "Lambda for short, event-driven or spiky work — processing an S3 upload, an SQS message, a scheduled job, or a small API — where you don't want to manage servers and idle time costs nothing. EC2 or containers for long-running services, steady high traffic (where Lambda gets expensive), work longer than 15 minutes, or when you need control of the runtime. A Spring Boot microservice with steady traffic usually belongs in containers."],
        ["ECS vs EKS?", "ECS is AWS's own, simpler container orchestrator, tightly integrated with AWS — less to learn and operate. EKS is managed Kubernetes: more complex, but standard and portable, with the whole Kubernetes ecosystem (Helm, operators, Argo CD). Teams already using Kubernetes, or wanting portability, pick EKS."],
        ["What is Fargate?", "A serverless compute engine for containers, used by ECS and EKS. You define the task's CPU and memory and Fargate runs it — no EC2 nodes to patch, scale or right-size. It costs more per unit of compute than well-used EC2, but saves operations work."],
        ["What are the limitations of Lambda?", "A 15-minute maximum per invocation, limited memory (up to 10 GB) and temporary disk, cold starts when a new instance spins up, and concurrency limits per account. It's stateless, so state goes to DynamoDB, S3 or similar. Long-running or steady high-volume workloads are usually cheaper on containers."]
      ],
      follow: [
        ["What is a Lambda cold start, and how do you reduce it for Java?", "When Lambda creates a new execution environment, it loads the runtime and your code and runs initialization — for a Java app with Spring, that can take seconds. Reduce it with Lambda SnapStart (it restores a snapshot of the initialized environment), provisioned concurrency, lighter frameworks, or GraalVM native images."],
        ["IaaS vs PaaS vs SaaS on AWS?", "IaaS gives raw infrastructure you manage — EC2. PaaS gives a platform where you only deploy code — Elastic Beanstalk. SaaS is a finished product you just use, with nothing to manage — from AWS, services like Amazon Rekognition (image analysis) or WorkMail are often given as examples."]
      ],
      tip: "Lambda fits nicely around a mainframe migration: small functions triggered by S3 file arrival can validate and convert the old fixed-width extract files into events or database rows."
    },
    {
      id: "a-ec2", p: 1,
      title: "EC2: pricing options, Auto Scaling, instance storage",
      line: "Pay On-Demand for flexibility, commit with Reserved Instances or Savings Plans for steady load, and use Spot for interruptible work. Auto Scaling keeps the right number of healthy instances.",
      pts: [
        "On-Demand: pay per second, no commitment, never interrupted by AWS.",
        "Reserved Instances / Savings Plans: commit for 1 or 3 years for up to about 72% off. More upfront payment and a longer term = a bigger discount.",
        "Spot: spare capacity for up to about 90% off, but AWS can reclaim it with a 2-minute warning — for batch jobs, CI and stateless workers.",
        "Dedicated Instances vs Dedicated Hosts: both run on hardware not shared with other customers; only Dedicated Hosts give socket/core visibility for bring-your-own-license (BYOL).",
        "Auto Scaling group: keeps between min and max instances across AZs, replaces unhealthy ones, scales on CloudWatch metrics.",
        "AMI = the image an instance boots from. Instance store = fast, temporary disk lost when the instance stops; EBS = persistent network disk."
      ],
      ask: [
        ["What EC2 pricing options are there, and when do you use each?", "On-Demand for unpredictable or short-term workloads — no commitment. Reserved Instances or Savings Plans for steady baseline load, committing for 1 or 3 years for up to about 72% off. Spot for fault-tolerant work like batch jobs or CI runners, at up to about 90% off, accepting that AWS can take the instance back with a two-minute warning."],
        ["What is an Auto Scaling group?", "A group of EC2 instances that keeps the count between a minimum and maximum, spread across AZs. It replaces unhealthy instances automatically and adds or removes instances based on policies — target tracking on CPU, request count per target, or a schedule. Combined with a load balancer, it gives both high availability and elasticity."],
        ["Dedicated Instance vs Dedicated Host?", "Both run your instances on hardware not shared with other AWS customers, and there's no performance or security difference. A Dedicated Host gives you the whole physical server and visibility of its sockets and cores, which is what bring-your-own-license software (like some Oracle or Windows licences) requires."]
      ],
      follow: [
        ["Reserved Instances vs Savings Plans?", "Reserved Instances commit to a specific instance family in a region (Standard) or allow some changes (Convertible). Savings Plans commit to a dollar amount of compute per hour; Compute Savings Plans apply automatically across EC2 families, regions, Fargate and Lambda. Savings Plans are more flexible, so they're the usual choice today."],
        ["How should an app on Spot instances handle interruptions?", "Be stateless and idempotent, checkpoint long work, and react to the two-minute interruption notice (from instance metadata or EventBridge) by draining and stopping cleanly. Spread across several instance types and AZs so a single capacity pool running dry doesn't take everything down."]
      ],
      gotcha: "Data on an instance store disk is lost when the instance stops or fails. Only use it for caches and scratch data; anything you need to keep goes on EBS or S3."
    },
    {
      id: "a-storage", p: 1,
      title: "Storage: S3, EBS, EFS, instance store",
      line: "S3 is object storage for files of any size, accessed over HTTP. EBS is a block disk for one instance in one AZ. EFS is a shared file system many instances can mount across AZs.",
      pts: [
        "S3: buckets and objects (up to 5 TB each), 11 nines of durability, strong read-after-write consistency.",
        "S3 storage classes: Standard, Intelligent-Tiering, Standard-IA, One Zone-IA, Glacier Instant / Flexible Retrieval, Glacier Deep Archive. Lifecycle rules move objects between them.",
        "S3 features: versioning, presigned URLs, event notifications (to Lambda, SQS, EventBridge), Block Public Access (on by default), default encryption (SSE-S3 since 2023).",
        "EBS: a block volume in one AZ, attached to one instance (Multi-Attach exists only for io1/io2). Snapshots go to S3.",
        "EFS: managed NFS, mounted by many instances across AZs at once.",
        "Storage Gateway: connects on-premises systems to AWS storage (File, Volume and Tape Gateway)."
      ],
      code: `// Presigned URL: let a client upload directly to S3, without passing the file through your service
S3Presigner presigner = S3Presigner.create();
PutObjectRequest put = PutObjectRequest.builder()
    .bucket("statements-bucket").key("uploads/" + fileId + ".pdf").build();

PresignedPutObjectRequest req = presigner.presignPutObject(p -> p
    .signatureDuration(Duration.ofMinutes(10))
    .putObjectRequest(put));

return req.url().toString();   // the client PUTs the file to this URL within 10 minutes`,
      ask: [
        ["What is the difference between S3, EBS and EFS?", "S3 is object storage: you store whole files by key over an HTTP API, it scales without limit and is very durable — good for uploads, backups, logs and static content. EBS is a block device — like a hard disk — attached to one EC2 instance in one AZ, for the OS or a database. EFS is a shared network file system that many instances across AZs can mount at once."],
        ["What are the S3 storage classes?", "Standard for frequently accessed data; Intelligent-Tiering, which moves objects between tiers automatically; Standard-IA and One Zone-IA for infrequent access at lower storage cost but with retrieval fees; and the Glacier classes — Instant Retrieval, Flexible Retrieval and Deep Archive — for archives, cheapest but slower or costlier to read. Lifecycle rules move data down the tiers as it ages."],
        ["What is a presigned URL?", "A time-limited URL, signed with your credentials, that lets someone download or upload a specific S3 object without having AWS credentials. Clients can upload large files straight to S3 without them passing through your service."],
        ["How do you secure an S3 bucket?", "Keep Block Public Access on, grant access through IAM roles and bucket policies with least privilege, enable default encryption (with KMS keys if you need control over them), and turn on versioning for important data. Serve public content through CloudFront instead of opening the bucket."]
      ],
      follow: [
        ["Is S3 strongly consistent?", "Yes. Since December 2020, S3 gives strong read-after-write consistency for all PUTs and DELETEs, including overwrites and listings. Older articles saying 'eventually consistent' are out of date."],
        ["What is S3 versioning used for?", "It keeps every version of an object, so overwrites and deletes can be undone — protection against accidents and ransomware. Combine it with lifecycle rules to expire old versions, and with MFA Delete or Object Lock for stricter protection."]
      ],
      gotcha: "An EBS volume can't be attached to an instance in a different AZ. To move it, take a snapshot and create a new volume from it in the target AZ.",
      tip: "Mainframe batch extracts can land in S3 (via Transfer Family or Storage Gateway), and an S3 event can trigger the processing — a common first step in migrations."
    },
    {
      id: "a-databases", p: 1,
      title: "Databases: RDS, Aurora, DynamoDB, ElastiCache, Redshift",
      line: "RDS and Aurora are managed relational databases. DynamoDB is a serverless key-value and document store. ElastiCache is managed Redis or Memcached. Redshift is the data warehouse.",
      pts: [
        "RDS: managed PostgreSQL, MySQL, MariaDB, Oracle, SQL Server — AWS does backups, patching and failover.",
        "RDS Multi-AZ: a synchronous standby in another AZ for automatic failover. Read replicas: asynchronous copies for scaling reads.",
        "Aurora: AWS's MySQL/PostgreSQL-compatible engine; storage keeps 6 copies across 3 AZs, up to 15 read replicas, fast failover. Serverless v2 scales automatically.",
        "DynamoDB: serverless NoSQL with single-digit-millisecond latency at any scale. Partition key (+ optional sort key), GSIs, on-demand or provisioned capacity.",
        "DynamoDB extras: DAX (in-memory cache, microsecond reads), Global Tables (multi-region, active-active), Streams, TTL.",
        "Others: ElastiCache (Redis / Valkey / Memcached), Redshift (petabyte-scale data warehouse), Neptune (graph), DocumentDB (MongoDB-compatible), EMR (Spark / Hadoop big-data processing)."
      ],
      ask: [
        ["RDS vs Aurora?", "Both are managed relational databases. RDS runs the standard engines on instances with EBS storage. Aurora is AWS's own MySQL- and PostgreSQL-compatible engine with a distributed storage layer — six copies across three AZs — so it has faster failover, more read replicas and better throughput, at a higher price. For new MySQL or PostgreSQL workloads that need high availability, Aurora is often the choice."],
        ["What is the difference between RDS Multi-AZ and read replicas?", "Multi-AZ keeps a synchronous standby in another AZ purely for high availability; if the primary fails, RDS fails over automatically, and in the classic setup the standby doesn't serve reads. Read replicas are asynchronous copies used to scale reads, and they can be in other regions; they may lag behind the primary."],
        ["When would you choose DynamoDB over RDS?", "When access patterns are known and key-based — get by id, query by partition key and sort key — and you need consistent low latency at very high scale with no servers to manage. Shopping carts, sessions, device data and idempotency keys are good fits. If you need joins, ad-hoc queries or complex transactions across many tables, use a relational database."],
        ["How do you design a DynamoDB table?", "Start from the access patterns. Pick a partition key with many distinct values so traffic spreads evenly, and a sort key for range queries within a partition — for example `PK = customerId`, `SK = orderDate#orderId`. Add global secondary indexes for other access patterns. Items are limited to 400 KB."]
      ],
      follow: [
        ["What is DAX?", "DynamoDB Accelerator: a managed, write-through in-memory cache in front of DynamoDB that cuts read latency from milliseconds to microseconds, with no change to how you call the API. It helps read-heavy workloads, but reads through it are eventually consistent."],
        ["Is a DynamoDB read strongly consistent?", "By default reads are eventually consistent, which is cheaper. You can ask for a strongly consistent read on the base table (not on global secondary indexes), which costs twice the read capacity. Global Tables replicate across regions asynchronously."],
        ["Who patches the database OS on RDS or Aurora?", "AWS. With managed databases, AWS handles the hardware, OS and engine patching within your maintenance window — part of the shared responsibility model. You're still responsible for your data, users, network access and encryption settings."]
      ],
      gotcha: "A DynamoDB partition key with few distinct values (like `status`) creates hot partitions that throttle no matter how much capacity you pay for."
    },
    {
      id: "a-messaging", p: 1,
      title: "Messaging: SQS, SNS, EventBridge, Kinesis, MSK, Step Functions",
      line: "SQS is a queue (one consumer per message), SNS is pub/sub fan-out, EventBridge routes events by rules, Kinesis and MSK are ordered, replayable streams, and Step Functions orchestrates workflows.",
      pts: [
        "SQS Standard: at-least-once delivery, best-effort order, nearly unlimited throughput. SQS FIFO: ordered per message group, deduplicated.",
        "SQS mechanics: a consumer receives a message, it's hidden for the visibility timeout, and the consumer deletes it when done; after `maxReceiveCount` failures it goes to a DLQ.",
        "SNS: publish once, deliver to many subscribers — SQS queues, Lambda, HTTP, email, SMS. SNS → several SQS queues = fan-out.",
        "EventBridge: an event bus with content-based rules, SaaS and AWS service events, plus EventBridge Scheduler for cron-style jobs.",
        "Kinesis Data Streams / Amazon MSK (managed Kafka): ordered per shard or partition, replayable, many consumer groups.",
        "Step Functions: a state machine coordinating Lambdas and services, with retries, branches and waits — handy for sagas."
      ],
      code: `// Spring Cloud AWS 3.x: SQS listener — the message is deleted only if the method returns normally
@SqsListener("orders-queue")
public void onOrder(OrderPlaced event) {
  orderProcessor.process(event);   // must be idempotent: SQS Standard can deliver twice
}
// After maxReceiveCount failed receives, SQS moves the message to the configured DLQ.`,
      ask: [
        ["SQS vs SNS?", "SQS is a queue: producers send messages, consumers poll for them, and each message is processed by one consumer and then deleted. SNS is publish/subscribe: a message published to a topic is pushed to every subscriber at once. A common pattern combines them — SNS fans out to several SQS queues, so each service gets its own durable copy."],
        ["SQS Standard vs FIFO?", "Standard queues give at-least-once delivery, best-effort ordering and almost unlimited throughput, so consumers must handle duplicates and out-of-order messages. FIFO queues keep strict order within a message group and deduplicate, at lower throughput. Use FIFO when the order of events per entity matters, with the entity id as the message group id."],
        ["What is the SQS visibility timeout?", "When a consumer receives a message, SQS hides it from other consumers for the visibility timeout (30 seconds by default). If the consumer deletes it in time, it's done; if not — the consumer crashed or was too slow — the message becomes visible again and is redelivered. Set it longer than your normal processing time."],
        ["SQS/SNS vs Kafka (MSK) vs Kinesis?", "SQS and SNS are simple, fully managed and cheap at low volume, but messages are deleted once consumed and there's no replay. Kafka (MSK) and Kinesis are durable, ordered logs: many consumer groups read the same stream at their own pace and can replay history. Choose SQS/SNS for task queues and notifications, Kafka or Kinesis for event streaming and pipelines."]
      ],
      follow: [
        ["What is a dead-letter queue in SQS?", "A separate queue where SQS moves messages that failed processing more than `maxReceiveCount` times. It stops poison messages from being retried forever and blocking work, and keeps them for investigation. Alert on DLQ depth, and redrive messages back to the source queue after a fix."],
        ["What is long polling in SQS?", "Instead of returning immediately when the queue is empty, a receive call waits up to 20 seconds for a message to arrive. It cuts empty responses and cost, and lowers latency compared with frequent short polls."],
        ["When would you use EventBridge instead of SNS?", "When you need content-based routing (rules that match on fields in the event), events from AWS services or SaaS partners, schema discovery, archive and replay, or scheduled events. SNS is simpler and faster for plain high-volume fan-out to known subscribers."]
      ],
      gotcha: "If processing takes longer than the visibility timeout, the same message is delivered to another consumer while the first is still working — duplicates even without failures.",
      tip: "Coming from Kafka and Avro: SQS has no schema registry or consumer offsets, and messages disappear once deleted. If several teams need the same events, or you need replay, MSK fits better than SQS."
    },
    {
      id: "a-vpc", p: 1,
      title: "VPC networking: subnets, security groups, NACLs, endpoints",
      line: "A VPC is your private network in a region, split into subnets (one per AZ). Security groups and NACLs control traffic, and endpoints let you reach AWS services without the internet.",
      pts: [
        "A VPC spans all AZs in a region; each subnet lives in exactly one AZ.",
        "Public subnet: route to an Internet Gateway. Private subnet: no direct route in; outbound internet goes through a NAT gateway (managed by AWS, placed in a public subnet).",
        "Security group: instance-level firewall, stateful, allow rules only. NACL: subnet-level firewall, stateless, allow and deny rules, evaluated in number order.",
        "Gateway endpoint: only S3 and DynamoDB, via route tables, free. Interface endpoint (PrivateLink): most services (S3 too), a private IP in your subnet, paid per hour and GB.",
        "VPC peering: a one-to-one link, not transitive. Transit Gateway: a hub connecting many VPCs and on-premises networks.",
        "On-premises: Site-to-Site VPN (encrypted, over the internet, quick to set up) or Direct Connect (a dedicated private line, consistent performance)."
      ],
      ask: [
        ["What is the difference between a security group and a NACL?", "A security group is attached to an instance or network interface, is stateful (return traffic is allowed automatically) and only has allow rules. A network ACL applies to a whole subnet, is stateless (you must allow return traffic explicitly) and has numbered allow and deny rules evaluated in order. Security groups are the main tool; NACLs are an extra coarse layer, like blocking an IP range."],
        ["What is the difference between a public and a private subnet?", "A public subnet has a route to an Internet Gateway, so resources with public IPs can be reached from the internet — load balancers, bastion hosts. A private subnet has no such route; its resources, like app servers and databases, can reach out through a NAT gateway but can't be reached from the internet directly."],
        ["Gateway endpoint vs interface endpoint?", "A gateway endpoint is a route-table target for S3 and DynamoDB only; it's free and keeps that traffic off the internet and the NAT gateway. An interface endpoint, powered by PrivateLink, puts a private network interface in your subnet for almost any AWS service (and S3), and is billed per hour and per GB."],
        ["VPC peering vs Transit Gateway?", "Peering connects two VPCs directly and isn't transitive — if A peers with B and B with C, A can't reach C — so many VPCs need a full mesh. Transit Gateway is a central hub: each VPC and on-premises connection attaches once, and routing between them is managed centrally. Use peering for a few VPCs, Transit Gateway at scale."]
      ],
      follow: [
        ["How do you connect an on-premises data centre to AWS?", "Site-to-Site VPN: an encrypted tunnel over the internet — quick and cheap, but with variable performance. Direct Connect: a dedicated private connection from your data centre to AWS — consistent bandwidth and latency, but it takes weeks to set up, and it isn't encrypted by default (add MACsec or a VPN over it). Banks often use Direct Connect with a VPN as backup."],
        ["What is AWS PrivateLink?", "A way to expose a service privately to other VPCs or accounts: consumers create an interface endpoint and reach the service through private IPs, without peering or the internet. Traffic only flows from consumer to provider, so it's simpler and safer than opening whole networks to each other."],
        ["How do you get a shell on a private EC2 instance without SSH?", "AWS Systems Manager Session Manager: the SSM agent on the instance connects out to AWS, and you open a session from the console or CLI. No inbound ports, no bastion host, no SSH keys, and every session is logged."]
      ],
      gotcha: "Private subnets reaching S3 through a NAT gateway pay NAT data-processing charges on every GB. Add a free S3 gateway endpoint.",
      tip: "Hybrid setups during a mainframe migration usually connect the data centre with Direct Connect (plus VPN backup), and new services in private subnets reach the mainframe through it."
    },
    {
      id: "a-iam", p: 1,
      title: "IAM: users, roles, policies, credentials",
      line: "IAM decides who can do what. Humans and apps should use roles with temporary credentials and least-privilege policies — not long-lived access keys or the root user.",
      pts: [
        "Root user: the account's email and password, with full access. Turn on MFA, lock it away, don't use it day to day.",
        "User: a long-term identity (password and/or access keys). Group: a set of users sharing policies.",
        "Role: an identity with no long-term credentials, assumed by a service (EC2, ECS task, Lambda), a user, or another account. STS issues temporary credentials.",
        "Policy: JSON allow/deny statements. Everything is denied by default, and an explicit Deny always wins.",
        "Access key id + secret access key = long-term programmatic credentials. Avoid them in apps; use roles.",
        "Apps get credentials automatically: EC2 instance profile, ECS task role, Lambda execution role, EKS Pod Identity or IRSA."
      ],
      code: `{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Action": ["sqs:ReceiveMessage", "sqs:DeleteMessage", "sqs:GetQueueAttributes"],
    "Resource": "arn:aws:sqs:ap-south-1:123456789012:orders-queue"
  }]
}
// least privilege: this role can only consume from one queue`,
      ask: [
        ["What is the difference between an IAM user and an IAM role?", "A user is a long-term identity for a person or app, with a password or access keys that don't expire on their own. A role has no permanent credentials; it's assumed by a trusted service, user or account, and STS issues temporary credentials that expire. Apps running on AWS should always use roles, so there are no keys to leak or rotate."],
        ["How does a Spring Boot app on EC2 or EKS get AWS credentials?", "From its role. On EC2, the instance profile's role credentials come from the instance metadata service; on ECS, from the task role; on EKS, from EKS Pod Identity or IRSA. The AWS SDK's default credentials provider chain finds them automatically, so there are no keys in the code or config."],
        ["What is the principle of least privilege?", "Give each identity only the permissions it needs for its job, on only the resources it needs — for example, receive and delete on one SQS queue rather than `sqs:*` on everything. It limits the damage if credentials leak or code has a bug."],
        ["How are IAM policies evaluated?", "Everything is denied by default. An explicit Allow in an applicable policy grants access, but an explicit Deny anywhere — identity policy, resource policy, or an Organizations service control policy — always wins. So the result is: explicit deny > explicit allow > implicit deny."]
      ],
      follow: [
        ["Identity-based vs resource-based policies?", "Identity-based policies attach to users, groups or roles and say what that identity can do. Resource-based policies attach to a resource — an S3 bucket, SQS queue or KMS key — and say who can access it, including other accounts. Cross-account access often uses a resource policy or a role in the target account that the other account can assume."],
        ["What would you do if an access key was committed to Git?", "Deactivate and delete the key immediately, then check CloudTrail for anything it was used for, and clean up. Rotating isn't enough — the key is already public. Then remove it from the Git history, and move the app to roles, with secret scanning in CI to prevent a repeat."]
      ],
      gotcha: "Never put access keys in `application.yml` or a Docker image. If code needs AWS access, give its compute a role."
    },
    {
      id: "a-security", p: 1,
      title: "Shared responsibility and security services",
      line: "AWS secures the cloud — hardware, facilities, network and managed-service infrastructure. You secure what you put in it — data, identities, configuration, encryption choices and your code.",
      pts: [
        "AWS: physical and environmental security, hardware, the global network, the virtualization layer, patching of managed services (RDS, Aurora, Lambda runtimes).",
        "Customer: your data and its classification, IAM, security group and network settings, encryption choices, guest OS patching on EC2, application security.",
        "KMS: manages encryption keys. AWS-managed keys vs customer managed keys (you control the key policy, rotation and disabling). CloudHSM for dedicated hardware.",
        "Secrets Manager: stores and rotates secrets like DB passwords. Parameter Store: config values and SecureStrings, with a free tier.",
        "Shield Standard: free, automatic DDoS protection. Shield Advanced: paid, extra protection for EC2, ELB, CloudFront, Route 53 and Global Accelerator, plus a response team.",
        "WAF: layer-7 rules (SQL injection, XSS, rate limits). GuardDuty: threat detection. Inspector: vulnerability scans of EC2, container images and Lambda. Macie: finds sensitive data in S3."
      ],
      ask: [
        ["Explain the shared responsibility model.", "AWS is responsible for security of the cloud: data centres, hardware, networking and the software running managed services. The customer is responsible for security in the cloud: their data, IAM, network rules, encryption settings, OS patching on EC2 and application code. The more managed the service, the more AWS covers — on Lambda you don't patch any OS, on EC2 you do."],
        ["How do you store database passwords for a service on AWS?", "In AWS Secrets Manager (or Parameter Store SecureString), encrypted with KMS, and read at startup through the service's IAM role — Spring Cloud AWS can load them as properties. Secrets Manager can also rotate RDS passwords automatically. Never in Git, images or plain environment files."],
        ["What does KMS do, and what is envelope encryption?", "KMS creates and controls encryption keys and logs their use to CloudTrail; most AWS services encrypt data with KMS keys. With envelope encryption, a data key encrypts the data, and the KMS key encrypts that data key, which is stored alongside the data. Large data never goes to KMS, and access to the KMS key controls access to everything."],
        ["Shield vs WAF?", "Shield protects against DDoS attacks at the network and transport layers — Standard is automatic and free, Advanced adds stronger protection and a response team. WAF is a web application firewall at layer 7: rules that block SQL injection, cross-site scripting, bad bots or too many requests from one IP, attached to CloudFront, an ALB or API Gateway."]
      ],
      follow: [
        ["Who is responsible for encrypting data in S3?", "The customer decides how data is protected. Since 2023 S3 encrypts every new object by default with S3-managed keys (SSE-S3), but choosing KMS keys, controlling who can use them, and encrypting on the client side are the customer's decisions — part of the 'data is the customer's responsibility' rule."],
        ["Secrets Manager vs Parameter Store?", "Secrets Manager is built for secrets: automatic rotation (especially for databases), cross-account access and replication, at a cost per secret. Parameter Store holds configuration and encrypted SecureStrings with a free standard tier, but no built-in rotation. Use Secrets Manager for credentials that should rotate, Parameter Store for config."],
        ["GuardDuty vs Inspector vs Macie?", "GuardDuty watches CloudTrail, VPC flow logs and DNS logs for threats — compromised credentials, crypto-mining, unusual API calls. Inspector scans EC2 instances, container images and Lambda functions for software vulnerabilities. Macie scans S3 for sensitive data like card numbers and personal information."]
      ]
    },
    {
      id: "a-monitoring", p: 1,
      title: "Monitoring and governance: CloudWatch, CloudTrail, Config, X-Ray, Trusted Advisor",
      line: "CloudWatch tells you how your systems are performing, CloudTrail tells you who did what, and Config tells you how your resources are configured and whether that's compliant.",
      pts: [
        "CloudWatch: metrics, logs (Logs Insights for queries), alarms and dashboards. Alarms can trigger Auto Scaling or SNS notifications.",
        "CloudTrail: a log of every API call — who, what, when, from where — for auditing, compliance and security investigations.",
        "AWS Config: records resource configurations over time and checks them against rules (for example, 'all S3 buckets encrypted').",
        "X-Ray: distributed tracing across services (or OpenTelemetry through the AWS Distro for OpenTelemetry).",
        "Trusted Advisor: checks for cost savings, security, fault tolerance, service limits and performance.",
        "Compute Optimizer: right-sizing recommendations for EC2, EBS, Lambda and Auto Scaling groups."
      ],
      ask: [
        ["CloudWatch vs CloudTrail vs Config?", "CloudWatch is for operational monitoring — metrics, logs and alarms about how your systems are performing. CloudTrail records API activity — who called what, when and from where — for auditing and security. AWS Config records how resources are configured over time and evaluates them against compliance rules."],
        ["How do you monitor a Spring Boot service on AWS?", "Export Micrometer metrics to CloudWatch (or Prometheus/Grafana), ship logs to CloudWatch Logs with the trace id in every line, and send traces through OpenTelemetry to X-Ray or another backend. Then set alarms on error rate, latency, and SQS or Kafka lag, sending notifications through SNS."],
        ["Someone deleted a production resource. How do you find out who?", "Search CloudTrail for the delete API call on that resource — it shows the identity, time, source IP and request details. Event history covers the last 90 days of management events; a trail delivering to S3 keeps them longer."]
      ],
      follow: [
        ["What does Trusted Advisor check?", "It inspects your account and recommends improvements in cost optimisation (idle resources), security (open ports, root MFA), fault tolerance (single-AZ resources), service limits, performance and operational excellence. The full set of checks needs a Business support plan or higher."]
      ],
      gotcha: "CloudWatch Logs keeps logs forever by default, which gets expensive. Set a retention period on every log group."
    },
    {
      id: "a-edge", p: 2,
      title: "Load balancers, Route 53, CloudFront, Global Accelerator",
      line: "ELB spreads traffic across targets in a region, Route 53 is DNS with smart routing, CloudFront caches content at the edge, and Global Accelerator routes users onto AWS's network through static anycast IPs.",
      pts: [
        "ALB (layer 7): HTTP/HTTPS, path and host routing, WebSockets, gRPC — the usual choice for web services and microservices.",
        "NLB (layer 4): TCP/UDP/TLS, very high throughput, ultra-low latency, static IPs. GWLB: for third-party network appliances.",
        "Route 53 routing policies: simple, weighted, latency, failover, geolocation, geoproximity, multivalue, IP-based — with health checks.",
        "CloudFront: CDN — caches static and dynamic content at edge locations, terminates TLS, integrates with WAF and Shield.",
        "Global Accelerator: two static anycast IPs; traffic enters the AWS network at the nearest edge and goes to the healthiest regional endpoint — fast failover, also for non-HTTP traffic."
      ],
      ask: [
        ["ALB vs NLB?", "An ALB works at layer 7: it understands HTTP, can route by path or host, handles WebSockets and gRPC, and integrates with WAF and Cognito — the default for web apps and microservices. An NLB works at layer 4 on TCP/UDP: extremely fast, handles millions of requests per second, and gives static IPs, which suits non-HTTP protocols or clients that need fixed IPs."],
        ["What routing policies does Route 53 support?", "Simple, weighted (split traffic by percentage — useful for canaries), latency-based (nearest region), failover (active-passive with health checks), geolocation and geoproximity (by user location), multivalue answer, and IP-based routing."],
        ["CloudFront vs Global Accelerator?", "CloudFront is a CDN: it caches content at edge locations, so repeated requests are served without reaching your origin. Global Accelerator doesn't cache; it gives static anycast IPs and routes each connection over AWS's backbone to the best healthy regional endpoint, with fast failover — good for APIs, gaming or non-HTTP traffic."]
      ],
      follow: [
        ["How would you do a blue-green deployment on AWS?", "Run blue and green as separate target groups behind one ALB and shift traffic with weighted target groups, or use Route 53 weighted records between two stacks. CodeDeploy automates blue-green for ECS and Lambda, including automatic rollback on alarms."]
      ]
    },
    {
      id: "a-ccp", p: 2,
      title: "Cloud Practitioner quick facts",
      line: "Exam-style facts that also come up as warm-up questions: why cloud, the Well-Architected pillars, pricing models, billing rules and the partner network.",
      pts: [
        "Six advantages of cloud: trade fixed (capital) expense for variable expense; benefit from massive economies of scale; stop guessing capacity; increase speed and agility; stop spending money running data centres; go global in minutes.",
        "Well-Architected Framework — 6 pillars: Operational Excellence, Security, Reliability, Performance Efficiency, Cost Optimization, Sustainability (added in 2021).",
        "Cloud Adoption Framework perspectives: Business, People, Governance, Platform, Security, Operations.",
        "Data transfer: inbound is free; outbound to the internet is charged (aggregated across services); traffic between AZs is charged; same-AZ traffic over private IPs is generally free.",
        "Credits apply in this order: soonest expiring → fewest applicable products → oldest.",
        "Cost tools: Pricing Calculator (estimate), Cost Explorer (analyse), Budgets (alert), Organizations consolidated billing (one bill, combined volume discounts)."
      ],
      ask: [
        ["What are the benefits of cloud computing?", "You pay for what you use instead of buying hardware up front, and AWS's scale lowers prices. You stop guessing capacity because you can scale up and down on demand, you can experiment and ship faster, you don't run data centres, and you can deploy to regions worldwide in minutes."],
        ["What are the pillars of the AWS Well-Architected Framework?", "Six: Operational Excellence, Security, Reliability, Performance Efficiency, Cost Optimization and Sustainability. Sustainability was added in 2021, so older material lists only five."],
        ["What is elasticity vs scalability?", "Scalability is the ability to handle more load by adding resources — horizontally (more instances) or vertically (bigger instances). Elasticity is doing that automatically in both directions, matching resources to demand as it changes, so you don't pay for idle capacity."],
        ["Which AWS support or partner options help with a migration?", "AWS Partners with consulting and services expertise help design, build and migrate workloads; technology (software) partners provide products that run on or integrate with AWS. AWS also offers the Migration Hub, the Application Migration Service, and Professional Services."]
      ],
      follow: [
        ["Which services can you reserve capacity for?", "EC2 (Reserved Instances and Savings Plans), RDS and Aurora reserved instances, DynamoDB reserved capacity, ElastiCache reserved nodes, Redshift reserved nodes and OpenSearch reserved instances. Compute Savings Plans also cover Fargate and Lambda."],
        ["What is the AWS Acceptable Use Policy?", "It describes prohibited uses of AWS services — like illegal content, attacks on other networks, spam, or security testing outside the allowed rules. Breaking it can get resources or the account suspended."]
      ],
      gotcha: "Older study notes say five Well-Architected pillars and 'free data transfer within a region'. Today there are six pillars, and traffic between AZs in the same region is charged."
    }
  ]
};
