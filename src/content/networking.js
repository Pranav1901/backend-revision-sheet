// Networking — layers, TCP/UDP, HTTP, TLS, DNS, real-time, CORS, IP basics
// Same card format as java.js. Wrap code words in `backticks` inside text.
// Optional `tip` field: a real-work tip, shown as "At work".

export default {
  id: "networking",
  name: "Networking",
  cards: [
    {
      id: "n-layers", p: 1,
      title: "OSI and TCP/IP models",
      line: "Networking is split into layers, each with one job. The OSI model has 7 layers; the TCP/IP model used on the internet has 4.",
      pts: [
        "OSI: 7 Application, 6 Presentation, 5 Session, 4 Transport, 3 Network, 2 Data Link, 1 Physical.",
        "TCP/IP: Application (HTTP, DNS, TLS), Transport (TCP, UDP), Internet (IP), Link (Ethernet, Wi-Fi).",
        "Layer 4 = ports and connections (TCP/UDP). Layer 3 = IP addresses and routing. Layer 2 = MAC addresses within a local network.",
        "Each layer wraps the one above: HTTP data → TCP segment → IP packet → Ethernet frame.",
        "Devices by layer: switch (L2), router (L3), L4 load balancer (TCP), L7 load balancer / API gateway (HTTP)."
      ],
      ask: [
        ["Explain the OSI model.", "Seven layers, from bottom to top: Physical (bits on the wire), Data Link (frames and MAC addresses), Network (IP addresses and routing), Transport (TCP/UDP, ports, reliability), Session, Presentation (encoding, encryption) and Application (HTTP, DNS). Each layer only talks to the layers directly above and below it, which keeps the parts independent."],
        ["OSI vs TCP/IP model?", "OSI is a 7-layer reference model used for teaching and talking about networks. TCP/IP is the 4-layer model the internet actually uses: Application, Transport, Internet and Link. The OSI Session, Presentation and Application layers are all folded into TCP/IP's Application layer."],
        ["At which layer do a switch, a router and a load balancer work?", "A switch works at layer 2, forwarding frames by MAC address inside a local network. A router works at layer 3, forwarding packets between networks by IP address. A load balancer works at layer 4 (TCP connections) or layer 7 (HTTP requests), depending on the type."]
      ],
      follow: [
        ["What is the difference between a MAC address and an IP address?", "A MAC address is a hardware address of a network card, used to deliver frames within one local network. An IP address is a logical address used to route packets across networks, and it can change. ARP maps an IP address to a MAC address on the local network."]
      ]
    },
    {
      id: "n-tcp-udp", p: 1,
      title: "TCP vs UDP, handshake and teardown",
      line: "TCP is connection-based, reliable and ordered. UDP is connectionless and fast, with no guarantees. TCP sets up a connection with a 3-way handshake.",
      pts: [
        "TCP: handshake, acknowledgements, retransmission, in-order delivery, flow control and congestion control.",
        "UDP: just send datagrams — no connection, no ordering, no retransmission. Lower latency and overhead.",
        "3-way handshake: client SYN → server SYN-ACK → client ACK. Costs one round trip before any data.",
        "Teardown: FIN / ACK in each direction (4 steps). The side that closes first waits in TIME_WAIT (2 × MSL) for stray packets.",
        "TCP uses: HTTP/1.1 and HTTP/2, databases, Kafka. UDP uses: DNS, video calls, gaming, QUIC (HTTP/3)."
      ],
      ask: [
        ["What is the difference between TCP and UDP?", "TCP is connection-oriented: it sets up a connection, numbers and acknowledges data, retransmits lost packets, and delivers bytes in order. UDP just sends independent packets with no connection, ordering or retransmission, so it's faster and lighter but unreliable. Use TCP when every byte must arrive correctly, and UDP when speed matters more than the odd lost packet."],
        ["Explain the TCP 3-way handshake.", "The client sends SYN with its starting sequence number. The server replies with SYN-ACK, acknowledging it and sending its own sequence number. The client sends ACK, and the connection is open — so every new connection costs one round trip before data flows."],
        ["Why does DNS use UDP?", "A DNS query and answer are usually small enough to fit in one packet each, so a TCP handshake would double the latency for no benefit. If the response is too big or the query fails, DNS can fall back to TCP."]
      ],
      follow: [
        ["What is TIME_WAIT, and why can it be a problem?", "After a connection closes, the side that closed first keeps it in TIME_WAIT for a while (twice the maximum segment lifetime) so late packets don't confuse a new connection on the same port. A client that opens and closes thousands of short connections can run out of local ports. Reusing connections with keep-alive and connection pools fixes it."],
        ["How does TCP handle congestion and flow control?", "Flow control stops a fast sender from overwhelming a slow receiver — the receiver advertises how much buffer space it has (the window). Congestion control stops senders from overwhelming the network — TCP starts slowly, grows its sending rate, and backs off when packets are lost."]
      ],
      tip: "Connection pooling (HikariCP for databases, a pooled HTTP client for REST calls) exists mainly to avoid paying TCP and TLS handshakes on every request."
    },
    {
      id: "n-url", p: 1,
      title: "What happens when you type a URL and press Enter",
      line: "DNS turns the name into an IP, TCP connects, TLS secures the connection, the browser sends an HTTP request, the server responds, and the browser renders the page.",
      pts: [
        "1. The browser parses the URL and checks its cache (and HSTS, which forces HTTPS).",
        "2. DNS lookup: browser cache → OS cache → resolver → root → TLD → authoritative server → IP address.",
        "3. TCP handshake with that IP on port 443.",
        "4. TLS handshake: agree on keys, check the server's certificate.",
        "5. HTTP request (method, path, headers, cookies) → load balancer → app server → database or cache → HTTP response.",
        "6. The browser parses HTML, fetches CSS, JS and images (often from a CDN), and renders the page."
      ],
      ask: [
        ["What happens when you type a URL in the browser and press Enter?", "The browser resolves the domain to an IP address through DNS, checking caches first. It opens a TCP connection to that IP on port 443 and does a TLS handshake to secure it, checking the server's certificate. Then it sends an HTTP GET request, which goes through load balancers to an app server that builds the response. The browser receives the HTML, fetches the CSS, JavaScript and images it references, and renders the page."],
        ["Which steps add the most latency, and how is it reduced?", "Each round trip: DNS lookup, TCP handshake, TLS handshake, and then the request itself, plus server time. It's reduced by DNS caching, keep-alive and connection reuse, TLS 1.3 (fewer round trips), HTTP/2 and HTTP/3, and CDNs that put content closer to users."]
      ],
      follow: [
        ["After a DNS change, why do some users still reach the old server?", "DNS answers are cached at many levels — browser, OS, ISP resolvers — for as long as the record's TTL says. Until those caches expire, some users still get the old IP. Lower the TTL well before a planned migration, and keep the old server running until traffic stops."],
        ["What is HSTS?", "HTTP Strict Transport Security: a response header telling the browser to use only HTTPS for this site for a set time. After that, the browser upgrades `http://` links itself, which blocks downgrade attacks on public Wi-Fi."]
      ]
    },
    {
      id: "n-http", p: 1,
      title: "HTTP: methods, status codes, versions, keep-alive",
      line: "HTTP is a request/response protocol. Know the methods and status codes, what's stateless about it, and what changed in HTTP/2 and HTTP/3.",
      pts: [
        "Methods: GET (read), POST (create / action), PUT (replace), PATCH (partial update), DELETE. GET, PUT and DELETE are idempotent.",
        "Status classes: 2xx success, 3xx redirect, 4xx client error, 5xx server error. Know 200, 201, 204, 301, 302, 304, 400, 401, 403, 404, 409, 429, 500, 502, 503, 504.",
        "HTTP is stateless — each request stands alone. State lives in cookies, tokens or the server's store.",
        "HTTP/1.1: keep-alive reuses a connection, but one request at a time on each connection.",
        "HTTP/2: binary, many requests multiplexed over one TCP connection, header compression.",
        "HTTP/3: runs on QUIC over UDP — no TCP head-of-line blocking, faster connection setup."
      ],
      ask: [
        ["What is the difference between GET and POST?", "GET reads a resource; its parameters go in the URL, it should have no side effects, and it can be cached and bookmarked. POST sends data in the body to create something or trigger an action; it isn't idempotent, so repeating it can create duplicates. GET URLs end up in logs and history, so never put sensitive data in them."],
        ["What do 401, 403, 502, 503 and 504 mean?", "401 Unauthorized: not authenticated — missing or invalid credentials. 403 Forbidden: authenticated but not allowed. 502 Bad Gateway: the proxy got an invalid response from the server behind it; 503 Service Unavailable: the server is overloaded or down for maintenance; 504 Gateway Timeout: the proxy gave up waiting for the server behind it."],
        ["What is the difference between HTTP/1.1, HTTP/2 and HTTP/3?", "HTTP/1.1 is text-based and handles one request at a time per connection, so browsers open several connections. HTTP/2 is binary and multiplexes many requests over one TCP connection with compressed headers, but one lost TCP packet still stalls all of them. HTTP/3 runs over QUIC on UDP, so a lost packet only stalls its own stream, and connections set up faster."],
        ["What does it mean that HTTP is stateless?", "The server doesn't remember anything between requests — each request carries everything needed to handle it. Logins and carts work by sending a cookie or token with every request, and the server looks up the state or reads it from the token."]
      ],
      follow: [
        ["What is HTTP keep-alive?", "Keeping the TCP (and TLS) connection open after a response so the next request can reuse it, avoiding a new handshake each time. It's the default in HTTP/1.1. Connection pools in HTTP clients rely on it."],
        ["What is the difference between 301, 302 and 304?", "301 is a permanent redirect — browsers and search engines remember the new URL. 302 is a temporary redirect. 304 Not Modified means 'your cached copy is still valid', sent in reply to a conditional request with `If-None-Match` or `If-Modified-Since`, so no body is sent."],
        ["Cookies vs tokens for authentication?", "A session cookie holds an id, and the server keeps the session; the browser sends it automatically, so CSRF protection is needed. A bearer token (like a JWT) is sent by the client in the Authorization header and can be checked without server-side state. Browser apps often keep tokens in HttpOnly cookies anyway, to keep them away from JavaScript."]
      ]
    },
    {
      id: "n-https", p: 1,
      title: "HTTPS and TLS",
      line: "HTTPS is HTTP over TLS. TLS checks the server's identity with a certificate, agrees on session keys, and then encrypts and integrity-protects all traffic.",
      pts: [
        "TLS gives confidentiality (encryption), integrity (tampering is detected) and authentication (you're talking to the real server).",
        "Certificates: the server's public key, signed by a Certificate Authority the client trusts. The client checks the chain, the hostname and the expiry date.",
        "Asymmetric crypto (key exchange, ECDHE) is used only to agree on keys; the data is encrypted with fast symmetric keys (AES, ChaCha20).",
        "TLS 1.3: one round trip for a full handshake, forward secrecy always on, old weak ciphers removed.",
        "mTLS: the client also presents a certificate — used between services and with partner banks.",
        "TLS is often terminated at the load balancer, with plain HTTP or new TLS behind it."
      ],
      ask: [
        ["How does HTTPS work?", "The browser opens a TCP connection and starts a TLS handshake. The server sends its certificate, and the browser checks it was signed by a trusted CA, matches the hostname and hasn't expired. Both sides then use a key exchange to agree on a shared secret, derive symmetric keys from it, and encrypt all HTTP traffic with those keys."],
        ["What is the difference between symmetric and asymmetric encryption?", "Symmetric encryption uses one shared key to encrypt and decrypt — fast, but both sides need the key. Asymmetric encryption uses a public/private key pair — anyone can encrypt with the public key, but only the private key can decrypt, or the private key signs and the public key verifies. TLS uses asymmetric crypto to agree on keys and symmetric encryption for the actual data."],
        ["What is a certificate, and how does the browser trust it?", "A certificate binds a domain name to a public key, and it's signed by a Certificate Authority. The browser has a built-in list of trusted root CAs, and checks the chain from the server's certificate up to one of them, plus the hostname, the validity dates and revocation status."]
      ],
      follow: [
        ["What is mutual TLS (mTLS)?", "In normal TLS only the server proves its identity. In mTLS the client also presents a certificate, so both sides are authenticated. It's common for service-to-service traffic (often handled by a service mesh) and for bank and partner integrations."],
        ["What is forward secrecy?", "Each session uses temporary keys from an ephemeral key exchange (ECDHE), so if the server's private key is stolen later, recorded past traffic still can't be decrypted. TLS 1.3 always uses it."],
        ["Where should TLS terminate?", "Often at the load balancer or ingress, which decrypts traffic, can route by HTTP content, and forwards to the services. Inside the network, traffic is either plain HTTP in a trusted network or re-encrypted (or mTLS) for zero-trust and compliance. Banking and card data usually require encryption all the way through."]
      ],
      gotcha: "An expired certificate takes a service down just as surely as a crash. Automate renewal (cert-manager, ACM, Let's Encrypt) and alert well before expiry — including on certificates in Java truststores for partner APIs."
    },
    {
      id: "n-dns", p: 2,
      title: "DNS",
      line: "DNS translates names like api.example.com into IP addresses through a hierarchy of servers, with caching at every level.",
      pts: [
        "Resolution: stub resolver → recursive resolver (ISP, 8.8.8.8) → root → TLD (.com) → authoritative server for the domain.",
        "Records: A (IPv4), AAAA (IPv6), CNAME (alias to another name), MX (mail), TXT (verification, SPF), NS (name servers).",
        "TTL: how long resolvers and clients may cache an answer.",
        "DNS can do simple load balancing and failover (several A records, health-checked routing like Route 53).",
        "Inside Kubernetes, CoreDNS resolves service names like `orders.default.svc.cluster.local`."
      ],
      ask: [
        ["How does DNS resolution work?", "The client asks a recursive resolver. If it hasn't cached the answer, the resolver asks a root server, which points to the TLD server for `.com`, which points to the domain's authoritative name servers, which return the IP. The resolver caches the answer for the record's TTL and returns it to the client."],
        ["What is the difference between an A record and a CNAME?", "An A record maps a name directly to an IPv4 address. A CNAME maps a name to another name, which must then be resolved again. You can't put a CNAME at the root of a domain (`example.com`), which is why DNS providers offer alias records."],
        ["What is TTL in DNS?", "Time to live: how many seconds a resolver may cache the answer. A long TTL means fewer lookups but slow changes; a short TTL means changes spread fast but more DNS traffic. Lower it before a planned migration."]
      ],
      follow: [
        ["Why can the JVM keep using an old IP after a DNS change?", "The JVM caches DNS lookups. With a security manager, successful lookups used to be cached forever; without one, the default is 30 seconds, controlled by `networkaddress.cache.ttl`. Long-lived connection pools also keep old connections open, so set a maximum connection lifetime as well."]
      ]
    },
    {
      id: "n-realtime", p: 2,
      title: "Polling, long polling, SSE, WebSockets, gRPC",
      line: "For server-to-client updates you can poll, hold a request open (long polling), stream events one way (SSE), or keep a two-way connection (WebSocket). gRPC is for fast service-to-service calls.",
      pts: [
        "Short polling: the client asks every few seconds. Simple, but wasteful and delayed.",
        "Long polling: the server holds the request until there's data or a timeout, then the client asks again.",
        "Server-Sent Events (SSE): one long HTTP response streaming events server → client. Auto-reconnect, text only.",
        "WebSocket: upgrades an HTTP connection into a full two-way channel. Chat, live trading, games.",
        "gRPC: Protobuf over HTTP/2 with generated clients and streaming. Great between services, awkward in browsers."
      ],
      ask: [
        ["WebSocket vs HTTP?", "HTTP is request/response — the client asks, the server answers, and the server can't send on its own. A WebSocket starts as an HTTP request that upgrades to a persistent two-way connection, so either side can send messages at any time with very little overhead. Use it when the server must push often, like chat or live prices."],
        ["Polling vs long polling vs SSE vs WebSocket?", "Polling asks repeatedly — simple, but slow to notice changes and wasteful. Long polling holds each request open until data arrives, which is better but still reconnects a lot. SSE streams server-to-client events over one HTTP response, good for notifications and dashboards. WebSockets give full two-way messaging, needed when the client also sends often."],
        ["When would you use gRPC instead of REST?", "For internal service-to-service calls with high volume or strict latency, when you want a typed contract and generated clients, or need streaming. REST with JSON stays better for public APIs, browsers and easy debugging."]
      ],
      follow: [
        ["What's hard about scaling WebSockets?", "Connections are long-lived, so servers are stateful: you need to know which server holds a user's connection (a registry in Redis) and route messages there through a pub/sub layer. Load balancers must support the upgrade and long idle times, and clients need reconnect-with-backoff for when servers restart."]
      ]
    },
    {
      id: "n-cors", p: 2,
      title: "CORS and the same-origin policy",
      line: "Browsers block JavaScript from reading responses from a different origin unless that server allows it with CORS headers. It's a browser rule — servers and tools like curl ignore it.",
      pts: [
        "Origin = scheme + host + port. `https://app.com` and `https://api.app.com` are different origins.",
        "Simple requests are sent, but the browser hides the response unless `Access-Control-Allow-Origin` allows the caller.",
        "Preflight: for PUT, DELETE, custom headers or JSON bodies, the browser first sends `OPTIONS` to ask permission.",
        "With cookies or credentials: `Access-Control-Allow-Credentials: true`, and the allowed origin can't be `*`.",
        "Spring: `@CrossOrigin` or a global `CorsConfigurationSource`; with Spring Security, enable `cors()` so the preflight isn't blocked."
      ],
      code: `@Bean
CorsConfigurationSource corsConfigurationSource() {
  CorsConfiguration c = new CorsConfiguration();
  c.setAllowedOrigins(List.of("https://app.example.com"));   // exact origins, not "*"
  c.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE"));
  c.setAllowedHeaders(List.of("Authorization", "Content-Type"));
  c.setAllowCredentials(true);
  UrlBasedCorsConfigurationSource src = new UrlBasedCorsConfigurationSource();
  src.registerCorsConfiguration("/api/**", c);
  return src;
}
// and in the SecurityFilterChain: http.cors(Customizer.withDefaults())`,
      ask: [
        ["What is CORS?", "Cross-Origin Resource Sharing: a way for a server to tell browsers which other origins may call it from JavaScript. By default the same-origin policy stops a page from reading responses from another origin. The server opts in with headers like `Access-Control-Allow-Origin`."],
        ["What is a preflight request?", "Before a 'non-simple' cross-origin request — like PUT, DELETE, a JSON body or an Authorization header — the browser sends an `OPTIONS` request asking which methods and headers are allowed. Only if the server's response allows it does the browser send the real request."],
        ["Why does my API work in Postman but fail in the browser?", "CORS is enforced only by browsers. Postman and curl don't care about origins, so they get the response; the browser blocks it because the server didn't return the right CORS headers — often because Spring Security rejected the OPTIONS preflight before CORS handling ran."]
      ],
      follow: [
        ["Is CORS a security feature for the server?", "Not really — it protects users' browsers from malicious sites reading data with the user's cookies. It doesn't stop non-browser clients from calling your API, so you still need real authentication and authorization."]
      ],
      gotcha: "`Access-Control-Allow-Origin: *` together with credentials doesn't work — browsers reject it. List the exact allowed origins."
    },
    {
      id: "n-ip", p: 2,
      title: "IP addresses, subnets, NAT, proxies",
      line: "IP addresses identify hosts; CIDR blocks group them into networks. NAT lets private addresses reach the internet, and proxies sit in the middle of traffic.",
      pts: [
        "Private IPv4 ranges: `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`. Not routable on the public internet.",
        "CIDR: `/24` = 256 addresses, `/16` = 65,536. The smaller the number after the slash, the bigger the network.",
        "NAT: translates private addresses to a public one for outbound traffic (a home router, an AWS NAT gateway).",
        "Forward proxy: sits in front of clients (corporate proxy). Reverse proxy: sits in front of servers (NGINX, load balancers, API gateways).",
        "Ports: 0–1023 are well known (80 HTTP, 443 HTTPS, 22 SSH, 53 DNS, 5432 PostgreSQL, 9092 Kafka)."
      ],
      ask: [
        ["What is a subnet and CIDR notation?", "A subnet is a range of IP addresses that forms one network. CIDR writes it as a base address plus how many leading bits are fixed: `10.0.1.0/24` fixes 24 bits, leaving 8 bits — 256 addresses. Cloud networks (like an AWS VPC) are carved into subnets this way."],
        ["Forward proxy vs reverse proxy?", "A forward proxy acts on behalf of clients — a company proxy that all employee traffic goes through, for filtering or caching. A reverse proxy acts on behalf of servers — clients talk to it, and it forwards to the right backend, adding TLS termination, load balancing and caching. NGINX, load balancers and API gateways are reverse proxies."],
        ["What is NAT, and why is it used?", "Network Address Translation rewrites the source address of outgoing packets from a private IP to a public one, and maps the replies back. It lets many machines with private addresses share one public IP, and keeps them unreachable from the internet unless they started the connection."]
      ],
      follow: [
        ["How does a service behind a load balancer know the real client IP?", "The proxy adds a header like `X-Forwarded-For` (or the standard `Forwarded` header) with the original client IP. In Spring Boot, set `server.forward-headers-strategy` so the app trusts these headers — but only from your own proxies, since clients can fake them."]
      ],
      tip: "In AWS, a `/24` subnet gives you 251 usable addresses, because AWS reserves 5 in every subnet. Plan subnet sizes with EKS in mind — every pod can take a VPC IP."
    }
  ]
};
