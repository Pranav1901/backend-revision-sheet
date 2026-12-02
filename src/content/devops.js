// DevOps — Docker, Kubernetes, CI/CD, deployment strategies, Git, IaC
// Same card format as java.js. Wrap code words in `backticks` inside text.
// Optional `tip` field: a real-work tip, shown as "At work".

export default {
  id: "devops",
  name: "DevOps",
  cards: [
    {
      id: "dv-docker", p: 1,
      title: "Docker basics: images, containers, layers",
      line: "An image is a read-only, layered template; a container is a running instance of it. Containers share the host's kernel, so they're far lighter than virtual machines.",
      pts: [
        "VM: a full guest OS on a hypervisor. Container: an isolated process using the host kernel (namespaces for isolation, cgroups for resource limits).",
        "Image layers: each Dockerfile instruction adds a cached layer; unchanged layers are reused on rebuild and pull.",
        "Registry: where images are stored and pulled from (Docker Hub, Amazon ECR, GitHub Container Registry).",
        "Volumes keep data outside the container's writable layer, which disappears with the container.",
        "Networking: containers on the same user-defined network reach each other by name.",
        "Docker Compose runs several containers together for local dev — app + Postgres + Kafka."
      ],
      code: `docker build -t orders-service:1.4.0 .        # build an image from the Dockerfile
docker run -d -p 8080:8080 --name orders \\
  -e SPRING_PROFILES_ACTIVE=dev orders-service:1.4.0
docker ps                                       # running containers
docker logs -f orders                           # follow logs
docker exec -it orders sh                       # shell inside the container
docker stats                                    # live CPU / memory per container
docker image ls && docker system prune          # list images, clean up unused ones`,
      ask: [
        ["What is the difference between a container and a virtual machine?", "A VM runs a full guest operating system on a hypervisor, so it's heavy — gigabytes in size and minutes to boot. A container is an isolated process that shares the host's kernel, using namespaces for isolation and cgroups for limits, so it's small and starts in seconds. VMs give stronger isolation; containers give density and speed."],
        ["What is the difference between an image and a container?", "An image is a read-only template made of layers — the app, its runtime and its dependencies. A container is a running instance of an image, with a thin writable layer on top. You can start many containers from one image."],
        ["How do image layers work?", "Each instruction in a Dockerfile creates a layer, and Docker caches it. When you rebuild, it reuses cached layers until it reaches a changed instruction, then rebuilds from there. So put things that change rarely, like dependencies, before things that change often, like your code."]
      ],
      follow: [
        ["How do you keep data when a container is removed?", "Use a volume (managed by Docker) or a bind mount (a host directory). The container's own writable layer is deleted with the container. In Kubernetes the equivalent is a PersistentVolume — though most services should keep state in a database, not on local disk."],
        ["What are namespaces and cgroups?", "Linux kernel features that make containers possible. Namespaces give a process its own view of process ids, network, mounts and hostname, so it looks isolated. Cgroups limit and measure its CPU, memory and I/O."]
      ]
    },
    {
      id: "dv-dockerfile", p: 1,
      title: "Writing a Dockerfile for a Spring Boot app",
      line: "Use a multi-stage build, a slim JRE base image, a non-root user, and let the JVM size its heap from the container's memory limit.",
      pts: [
        "Multi-stage build: compile with the JDK in one stage, copy only the jar into a small JRE image.",
        "Copy `pom.xml` and download dependencies before copying `src`, so the dependency layer stays cached.",
        "Run as a non-root user; add a `.dockerignore` (target, .git, logs).",
        "ENTRYPOINT in exec form (`[\"java\", \"-jar\", \"app.jar\"]`) so Java is PID 1 and receives SIGTERM.",
        "JVMs are container-aware since JDK 10 (and 8u191). Set `-XX:MaxRAMPercentage=75` instead of a fixed `-Xmx`.",
        "Alternatives: `./mvnw spring-boot:build-image` (Buildpacks) or Jib build images without writing a Dockerfile."
      ],
      code: `# ---- build stage ----
FROM eclipse-temurin:21-jdk AS build
WORKDIR /app
COPY mvnw pom.xml ./
COPY .mvn .mvn
RUN ./mvnw -q dependency:go-offline           # cached until pom.xml changes
COPY src src
RUN ./mvnw -q package -DskipTests             # assumes <finalName>app</finalName>

# ---- runtime stage ----
FROM eclipse-temurin:21-jre
WORKDIR /app
RUN useradd --system appuser
USER appuser
COPY --from=build /app/target/app.jar app.jar
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=75"
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]`,
      ask: [
        ["How would you write a Dockerfile for a Spring Boot app?", "A multi-stage build: the first stage uses a JDK image to run Maven and build the jar, and the second uses a slim JRE image and copies in only the jar. I copy the pom and download dependencies before the source, for layer caching. I also run as a non-root user and start Java with an exec-form ENTRYPOINT."],
        ["What is the difference between CMD and ENTRYPOINT?", "ENTRYPOINT sets the program the container always runs. CMD gives default arguments, or a default command, which you can override easily with `docker run image <args>`. A common pattern is ENTRYPOINT for the executable and CMD for default arguments."],
        ["What is a multi-stage build, and why use it?", "A Dockerfile with several FROM stages, where later stages copy only what they need from earlier ones. Build tools, source code and caches stay in the build stage, so the final image is much smaller and has less attack surface."],
        ["COPY vs ADD?", "COPY just copies files from the build context. ADD can also unpack local tar archives and download URLs, which is surprising behaviour. Use COPY unless you specifically need ADD's extras."]
      ],
      follow: [
        ["How does the JVM behave inside a container with a memory limit?", "Modern JVMs read the container's cgroup limits, so CPU count and default heap size follow the container, not the host. The default maximum heap is only 25% of the container's memory, so set `-XX:MaxRAMPercentage` to around 70–75%. Leave headroom for metaspace, thread stacks, direct buffers and GC structures, or the container gets OOMKilled."],
        ["How do you make images smaller and safer?", "Use a JRE or distroless base instead of a full JDK or OS image, use multi-stage builds, don't run as root, pin base image versions, and scan images for vulnerabilities in CI (Trivy, Amazon ECR scanning). A custom runtime built with `jlink` shrinks it further."]
      ],
      gotcha: "`ENTRYPOINT java -jar app.jar` (shell form) runs Java under `/bin/sh -c`, so the shell is PID 1 and SIGTERM may never reach Java — no graceful shutdown. Use the exec form with square brackets."
    },
    {
      id: "dv-k8s", p: 1,
      title: "Kubernetes core objects",
      line: "Kubernetes runs your containers across a cluster and keeps the desired state you declare: a Deployment keeps N pods running, a Service gives them one stable address, and an Ingress routes outside traffic in.",
      pts: [
        "Pod: the smallest unit — one or more containers sharing a network and storage. Pods are disposable.",
        "Deployment → ReplicaSet → Pods: declares how many replicas of which image; handles rolling updates and rollbacks.",
        "Service: a stable virtual IP and DNS name in front of matching pods. Types: ClusterIP (default, internal), NodePort, LoadBalancer.",
        "Ingress: HTTP routing from outside (host and path rules, TLS) to Services, through an ingress controller.",
        "ConfigMap for settings, Secret for credentials (only base64-encoded by default — enable encryption at rest).",
        "Others: StatefulSet (stable identity — databases, Kafka), DaemonSet (one per node — log agents), Job and CronJob, Namespace."
      ],
      code: `apiVersion: apps/v1
kind: Deployment
metadata: { name: orders }
spec:
  replicas: 3
  selector: { matchLabels: { app: orders } }
  template:
    metadata: { labels: { app: orders } }
    spec:
      containers:
        - name: orders
          image: 1234.dkr.ecr.ap-south-1.amazonaws.com/orders:1.4.0
          ports: [ { containerPort: 8080 } ]
          envFrom: [ { configMapRef: { name: orders-config } }, { secretRef: { name: orders-db } } ]
---
apiVersion: v1
kind: Service
metadata: { name: orders }
spec:
  selector: { app: orders }          # routes to pods with this label
  ports: [ { port: 80, targetPort: 8080 } ]`,
      ask: [
        ["What is a Pod?", "The smallest deployable unit in Kubernetes: one or more containers that share a network namespace (one IP, talking over localhost) and can share volumes. Usually it's one app container, sometimes with a sidecar. Pods are disposable — when one dies, a controller creates a new one with a new IP."],
        ["What is the difference between a Deployment and a Pod?", "A Pod is a single running instance. A Deployment manages pods: it keeps the desired number of replicas running, replaces failed ones, and does rolling updates and rollbacks when you change the image. You almost never create pods directly."],
        ["What is a Service, and why is it needed?", "Pods come and go and their IPs change, so a Service gives a stable virtual IP and DNS name and load-balances across the pods matching its label selector. ClusterIP is internal only, NodePort opens a port on every node, and LoadBalancer creates a cloud load balancer."],
        ["ConfigMap vs Secret?", "Both inject configuration into pods as environment variables or files. ConfigMaps hold normal settings; Secrets hold sensitive values like passwords and keys, with tighter access control. Secrets are only base64-encoded by default, so enable encryption at rest, or pull secrets from a vault or AWS Secrets Manager."]
      ],
      follow: [
        ["Deployment vs StatefulSet?", "A Deployment's pods are interchangeable — random names, any can be replaced. A StatefulSet gives each pod a stable name (`kafka-0`, `kafka-1`), stable storage that follows it, and ordered startup and shutdown. Use it for databases, Kafka and ZooKeeper; use Deployments for stateless services."],
        ["Service vs Ingress?", "A Service exposes a set of pods inside the cluster, or via a node port or cloud load balancer, mostly at layer 4. An Ingress is layer-7 HTTP routing — host and path rules and TLS — that sends outside traffic to the right Services through an ingress controller like NGINX or the AWS Load Balancer Controller."]
      ]
    },
    {
      id: "dv-k8s-deploy", p: 1,
      title: "Running Java well on Kubernetes: probes, resources, scaling, shutdown",
      line: "Tell Kubernetes when your app is alive and ready, how much CPU and memory it needs, how to scale it, and give it time to shut down cleanly.",
      pts: [
        "Liveness probe: is the process stuck? Failing → the container is restarted.",
        "Readiness probe: can it take traffic right now? Failing → the pod is removed from the Service, not restarted.",
        "Startup probe: holds off liveness checks while a slow JVM app starts.",
        "Requests are used for scheduling; limits are enforced. Over the CPU limit → throttled. Over the memory limit → OOMKilled (exit code 137).",
        "HPA scales replicas on CPU, memory or custom metrics like Kafka lag.",
        "Graceful shutdown: on SIGTERM, Spring Boot stops accepting requests and finishes in-flight ones (the default since Boot 3.4)."
      ],
      code: `containers:
  - name: orders
    resources:
      requests: { cpu: "500m", memory: "768Mi" }
      limits:   { memory: "768Mi" }              # many teams set no CPU limit to avoid throttling
    startupProbe:
      httpGet: { path: /actuator/health/liveness, port: 8080 }
      failureThreshold: 30
      periodSeconds: 5                           # up to 150 s to start
    livenessProbe:
      httpGet: { path: /actuator/health/liveness, port: 8080 }
    readinessProbe:
      httpGet: { path: /actuator/health/readiness, port: 8080 }
    lifecycle:
      preStop: { exec: { command: ["sleep", "10"] } }   # let the load balancer stop sending traffic first
terminationGracePeriodSeconds: 45`,
      ask: [
        ["What is the difference between liveness and readiness probes?", "A liveness probe checks whether the app is alive; if it keeps failing, Kubernetes restarts the container. A readiness probe checks whether the app can serve traffic right now; if it fails, the pod is taken out of the Service's endpoints but not restarted. Spring Boot Actuator provides both at `/actuator/health/liveness` and `/actuator/health/readiness`."],
        ["What are resource requests and limits?", "Requests are what the scheduler reserves for the pod when choosing a node. Limits are the maximum it may use: going over the CPU limit gets the container throttled, and going over the memory limit gets it killed (OOMKilled). For Java, set the memory request and limit equal, and size the heap well below it."],
        ["How does a rolling update work?", "The Deployment creates pods with the new version a few at a time and removes old ones as the new ones become ready, controlled by `maxSurge` and `maxUnavailable`. If the new pods never become ready, the rollout stalls and the old pods keep serving; `kubectl rollout undo` goes back."],
        ["How do you make shutdown graceful?", "Kubernetes sends SIGTERM and waits `terminationGracePeriodSeconds` before SIGKILL. With graceful shutdown on, Spring Boot stops taking new requests and finishes in-flight ones. A short `preStop` sleep helps, because the load balancer may keep sending requests for a few seconds after the pod starts terminating."]
      ],
      follow: [
        ["Why shouldn't a liveness probe check the database?", "If the database has a problem, every pod fails liveness and gets restarted at once — a restart storm that doesn't fix the database and makes recovery slower. Liveness should only check the app itself; put dependency checks in readiness, if anywhere."],
        ["Why use a startup probe for Spring Boot apps?", "A big Spring app can take 30–60 seconds or more to start. Without a startup probe you'd need a long `initialDelaySeconds` on liveness, or it kills the pod mid-startup in a loop. The startup probe gives startup its own generous budget, then hands over to the normal liveness checks."],
        ["How would you autoscale a Kafka consumer service?", "CPU isn't a good signal for consumers — lag is. Use KEDA or an HPA on a custom metric of consumer group lag, and cap replicas at the number of partitions, since extra consumers would sit idle."]
      ],
      gotcha: "A tight CPU limit on a JVM causes heavy throttling during startup and GC, which looks like random latency spikes. Many teams set a CPU request but no CPU limit for Java services."
    },
    {
      id: "dv-k8s-debug", p: 1,
      title: "Troubleshooting pods: CrashLoopBackOff, OOMKilled, ImagePullBackOff",
      line: "Most pod problems show up as a status. Read it with `kubectl describe` and the logs — including the previous container's logs — and you'll usually find the cause quickly.",
      pts: [
        "CrashLoopBackOff: the container keeps exiting, and Kubernetes waits longer between restarts. Find out why it exits.",
        "OOMKilled (exit code 137): it went over its memory limit — heap too big for the limit, or a memory leak.",
        "ImagePullBackOff: wrong image name or tag, or no permission to pull from the registry.",
        "Pending: no node has enough requested CPU or memory, or a volume can't be attached.",
        "Running but not Ready: the readiness probe is failing.",
        "Tools: `kubectl get / describe / logs --previous / exec / top / get events`."
      ],
      code: `kubectl get pods -n orders                        # status and restart counts
kubectl describe pod orders-7d9f-x2k -n orders     # events, last state, exit code, probe failures
kubectl logs orders-7d9f-x2k --previous -n orders  # logs of the container that crashed
kubectl get events -n orders --sort-by=.lastTimestamp
kubectl top pod -n orders                          # live CPU / memory (needs metrics-server)
kubectl exec -it orders-7d9f-x2k -n orders -- sh   # shell inside the container
kubectl rollout status deploy/orders -n orders
kubectl rollout undo deploy/orders -n orders       # roll back to the previous version`,
      ask: [
        ["A pod is in CrashLoopBackOff. How do you debug it?", "CrashLoopBackOff means the container keeps exiting, so I look for why. `kubectl describe pod` shows the exit code and recent events, and `kubectl logs --previous` shows the logs of the crashed container. Common causes are a startup exception (bad config, missing secret, database unreachable), OOMKilled, or a liveness probe killing a slow-starting app."],
        ["What does OOMKilled mean, and how do you fix it?", "The container used more memory than its limit, so the kernel killed it, with exit code 137. For Java, check that the heap (`MaxRAMPercentage`) plus non-heap memory — metaspace, threads, direct buffers — fits under the limit. If memory keeps growing over time, take a heap dump and look for a leak."],
        ["A pod is stuck in Pending. Why?", "The scheduler can't place it. `kubectl describe pod` usually says why: no node has enough CPU or memory for its requests, a node selector or taint doesn't match, or a PersistentVolumeClaim can't be bound. Fix the requests, add nodes, or fix the constraints."]
      ],
      follow: [
        ["Exit code 137 vs 143 vs 1?", "137 means the process was killed with SIGKILL — usually OOMKilled, or not stopping within the grace period. 143 means it exited on SIGTERM — a normal stop. 1 (or other non-zero codes) usually means the app itself crashed — check the logs."],
        ["A deployment went out and errors spiked. What do you do first?", "Roll back first (`kubectl rollout undo` or redeploy the previous version), then investigate — restoring service matters more than finding the cause right away. Compare logs and metrics before and after, and check config and secret changes too, not just the code."]
      ],
      tip: "Make sure your app logs the real startup failure clearly (missing property, database refused) before it exits — then `kubectl logs --previous` answers most CrashLoopBackOff tickets in seconds."
    },
    {
      id: "dv-cicd", p: 1,
      title: "CI/CD pipelines",
      line: "Continuous Integration builds and tests every change automatically. Continuous Delivery keeps every build ready to release; Continuous Deployment releases it to production automatically.",
      pts: [
        "CI: every push or PR → build, unit tests, static analysis, security scans. Broken builds are fixed fast.",
        "Continuous Delivery: the pipeline produces a releasable artifact; going to production is one manual approval.",
        "Continuous Deployment: every change that passes the pipeline goes to production automatically.",
        "Typical Java pipeline: build → unit tests → Sonar → build image → scan image → push to ECR → deploy to dev → integration tests → promote to staging → prod.",
        "Build once, deploy the same image everywhere; only config changes per environment.",
        "Tools: Jenkins, GitHub Actions, GitLab CI; GitOps with Argo CD or Flux for Kubernetes."
      ],
      code: `# .github/workflows/ci.yml (simplified)
on: [push, pull_request]
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-java@v4
        with: { distribution: temurin, java-version: "21", cache: maven }
      - run: ./mvnw -B verify                          # compile + unit + integration tests
      - run: docker build -t $REGISTRY/orders:\${{ github.sha }} .
      - run: trivy image --exit-code 1 --severity CRITICAL $REGISTRY/orders:\${{ github.sha }}
      - run: docker push $REGISTRY/orders:\${{ github.sha }}   # tag = commit sha, never "latest"`,
      ask: [
        ["What is CI/CD?", "Continuous Integration means every change is merged often and automatically built and tested, so problems show up within minutes. Continuous Delivery means the pipeline always produces a tested artifact ready to release, with a manual approval for production. Continuous Deployment goes one step further and releases every passing change automatically."],
        ["Describe a CI/CD pipeline you've worked with.", "On every pull request: Maven build, unit tests, Sonar quality gate and dependency scanning. On merge to main: build the Docker image tagged with the commit SHA, scan it, push it to ECR, deploy to dev, and run integration tests. Promotion to staging and production uses the same image, with approval gates and an automatic rollback if health checks fail."],
        ["Why build once and deploy the same artifact everywhere?", "If you rebuild for each environment, what you tested isn't exactly what you release — dependency versions or build settings can differ. Building one image, tagged with the commit, and only changing configuration per environment guarantees production runs what was tested."]
      ],
      follow: [
        ["What is GitOps?", "The desired state of each environment — Kubernetes manifests or Helm values — lives in Git, and a controller like Argo CD keeps the cluster in sync with it. Deploying means merging a pull request that changes the image tag; rolling back means reverting it. Every change is reviewed and audited through Git."],
        ["How do you handle database schema changes in CI/CD?", "With versioned migrations — Flyway or Liquibase — run automatically before the new app version starts. Changes must be backward-compatible with the running version (expand, then contract: add the new column, deploy code that uses it, remove the old column in a later release), so rolling updates and rollbacks keep working."]
      ],
      gotcha: "Deploying the `latest` tag makes it impossible to know what's running or to roll back reliably. Tag images with the commit SHA or a version."
    },
    {
      id: "dv-deploy-strategies", p: 1,
      title: "Deployment strategies: rolling, blue-green, canary, feature flags",
      line: "How you swap the old version for the new one decides how risky a release is and how fast you can roll back.",
      pts: [
        "Recreate: stop the old version, start the new one. Simple, with downtime.",
        "Rolling: replace instances a few at a time. No downtime; old and new versions run side by side for a while.",
        "Blue-green: run the new version (green) next to the old (blue), then switch all traffic at once. Instant rollback, but double the resources.",
        "Canary: send a small share of traffic (say 5%) to the new version, watch the metrics, then increase step by step.",
        "Feature flags: deploy code switched off, then turn it on for some users — separates deploying from releasing.",
        "Every strategy except recreate needs the old and new versions to be compatible (APIs, database schema, event formats)."
      ],
      ask: [
        ["What is blue-green deployment?", "You keep two identical environments. Blue serves production while you deploy the new version to green and test it. Then you switch the router or load balancer to green in one step; if something's wrong, you switch back to blue instantly. The cost is running two environments during the release."],
        ["What is a canary release?", "You release the new version to a small slice of traffic first — say 5% — and compare its error rate and latency with the old version. If it looks healthy, you increase the share step by step until it's at 100%; if not, you route everything back. It limits the impact of a bad release to a few users."],
        ["Rolling update vs blue-green vs canary?", "A rolling update replaces instances gradually and is the Kubernetes default — no extra cost, but rollback means rolling back again. Blue-green switches everything at once with instant rollback, but needs double capacity. Canary exposes a small share of real traffic first, so it's the safest for risky changes, but needs good metrics and traffic splitting (a service mesh or a smart load balancer)."]
      ],
      follow: [
        ["What are feature flags, and why use them?", "Switches in configuration that turn a feature on or off at runtime, for everyone or for specific users. You can deploy code early with the flag off, release it gradually, and turn it off instantly without a redeploy. The cost is extra code paths — remove old flags regularly."],
        ["How do you handle database changes with blue-green or rolling deployments?", "Both versions run against the same database for a while, so schema changes must work with both: expand first (add nullable columns or new tables), deploy, migrate the data, and only contract (drop old columns) in a later release. Never rename or drop something the old version still uses."]
      ],
      tip: "In a mainframe migration, a canary or parallel run per capability is the safest cutover: route a small share of real transactions to the new service, compare the results with the mainframe, then increase."
    },
    {
      id: "dv-git", p: 1,
      title: "Git: merge vs rebase, reset vs revert, branching",
      line: "Know how to combine branches, undo changes safely, and which branching model your team uses.",
      pts: [
        "Merge: joins two histories with a merge commit; history stays true but can get busy.",
        "Rebase: replays your commits on top of another branch for a straight line; it rewrites commit ids.",
        "Never rebase commits others have already pulled (shared branches).",
        "`git revert`: a new commit that undoes an old one — safe on shared branches. `git reset`: moves the branch pointer — rewrites history.",
        "`cherry-pick`: copy one commit onto another branch (like a hotfix). `stash`: park uncommitted changes.",
        "Branching: trunk-based (short-lived branches, frequent merges, feature flags) vs GitFlow (develop, release and hotfix branches)."
      ],
      code: `git switch -c feature/payment-retry       # new branch
git fetch origin && git rebase origin/main  # update my branch on top of main
git rebase -i HEAD~3                        # squash / reword my last 3 commits before the PR
git revert 4f2a9c1                          # undo a bad commit on main, safely
git reset --soft HEAD~1                     # undo my last local commit, keep the changes staged
git cherry-pick 9e1b7d2                     # bring one fix onto the release branch
git stash && git stash pop                  # park and restore uncommitted work
git bisect start                            # binary-search for the commit that broke things`,
      ask: [
        ["What is the difference between git merge and git rebase?", "Merge combines two branches by creating a merge commit, keeping both histories as they happened. Rebase moves your commits to start from the tip of another branch, giving a straight history, but it rewrites those commits with new ids. I rebase my own feature branch on main before a PR, and merge into shared branches."],
        ["What is the difference between git reset and git revert?", "`git revert` creates a new commit that undoes an earlier one, so history is kept — safe on shared branches. `git reset` moves the branch pointer back, removing commits from the branch history: `--soft` keeps the changes staged, `--mixed` keeps them unstaged, `--hard` throws them away. Only reset commits that haven't been pushed and shared."],
        ["What branching strategy have you used?", "Mostly trunk-based development: short-lived feature branches off main, merged through pull requests with CI checks within a day or two, and feature flags for unfinished work. GitFlow, with develop, release and hotfix branches, suits teams with scheduled releases, but long-lived branches cause painful merges."]
      ],
      follow: [
        ["What is git cherry-pick used for?", "Applying one specific commit from one branch onto another — typically copying a hotfix from main to a release branch without bringing along everything else."],
        ["How do you resolve a merge conflict?", "Git marks the conflicting parts in the files. I look at both sides, decide the correct combined result — often talking to whoever wrote the other change — edit the file, run the tests, then `git add` and continue the merge or rebase."],
        ["What is git fetch vs git pull?", "`git fetch` downloads new commits from the remote but doesn't change your working branch. `git pull` is fetch plus a merge (or a rebase, with `--rebase`) into your current branch."]
      ],
      gotcha: "`git push --force` on a shared branch can wipe out other people's commits. If you must force-push your own branch, use `--force-with-lease`."
    },
    {
      id: "dv-iac", p: 2,
      title: "Infrastructure as Code: Terraform and Helm",
      line: "Describe infrastructure and deployments in versioned files instead of clicking in consoles. Terraform manages cloud resources; Helm packages Kubernetes manifests.",
      pts: [
        "Terraform: declarative `.tf` files → `terraform plan` shows the changes → `terraform apply` makes them.",
        "Terraform state records what it manages. Keep it remote and locked (for example S3 with locking), never on a laptop.",
        "Modules: reusable building blocks (a VPC, an EKS cluster, an RDS database).",
        "Helm: a chart is a templated set of Kubernetes manifests; `values.yaml` holds the settings per environment.",
        "`helm upgrade --install` deploys a release; `helm rollback` goes back to an earlier revision.",
        "Alternatives: AWS CloudFormation / CDK, Pulumi, Kustomize."
      ],
      code: `# Terraform: an SQS queue with a dead-letter queue
resource "aws_sqs_queue" "orders_dlq" {
  name = "orders-dlq"
}

resource "aws_sqs_queue" "orders" {
  name                       = "orders"
  visibility_timeout_seconds = 60
  redrive_policy = jsonencode({
    deadLetterTargetArn = aws_sqs_queue.orders_dlq.arn
    maxReceiveCount     = 5
  })
}`,
      ask: [
        ["What is Infrastructure as Code, and why use it?", "Defining servers, networks, databases and permissions in code files, kept in Git and applied by a tool. Environments become reproducible, changes are reviewed in pull requests, there's a history of who changed what, and you can recreate an environment from scratch. It also stops 'click-ops' drift between environments."],
        ["How does Terraform work?", "You declare the resources you want in HCL. `terraform plan` compares that with the state file and the real cloud, and shows what it will create, change or destroy; `terraform apply` makes those changes and updates the state. Providers translate the resources into cloud API calls."],
        ["What is Helm?", "A package manager for Kubernetes. A chart is a set of templated manifests — Deployment, Service, Ingress — with a `values.yaml` file for settings, so one chart serves every environment with different values. Helm tracks each release's revisions, so you can upgrade and roll back."]
      ],
      follow: [
        ["Why is Terraform state important, and how do you store it?", "The state maps your code to the real resource ids. If it's lost or two people apply at once, Terraform can create duplicates or destroy the wrong things. Store it remotely (for example in S3) with locking, restrict access because it can contain secrets, and never edit it by hand."],
        ["What is configuration drift?", "When the real infrastructure no longer matches the code — usually because someone changed something by hand in the console. `terraform plan` shows the drift. The fix is to bring the change into code, or let Terraform revert it, and to limit console write access."]
      ]
    }
  ]
};
