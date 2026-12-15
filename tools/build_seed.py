"""Generates seed/*.csv for the SDE Prep 2027 sheet. Run: python tools/build_seed.py"""
import csv, json, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'seed')
os.makedirs(OUT, exist_ok=True)

TOPIC = ['id', 'category', 'title', 'link', 'difficulty', 'status', 'date_done', 'confidence', 'revisit_date', 'companies', 'notes']

def write(slug, headers, rows):
    with open(os.path.join(OUT, f'{slug}.csv'), 'w', newline='', encoding='utf-8') as f:
        w = csv.writer(f)
        w.writerow(headers)
        for r in rows:
            w.writerow([r.get(h, '') for h in headers])

def topic_rows(prefix, items):
    rows = []
    for i, it in enumerate(items, 1):
        cat, title, link, diff = it[:4]
        rows.append({'id': f'{prefix}-{i:03d}', 'category': cat, 'title': title, 'link': link,
                     'difficulty': diff, 'status': 'To do', 'companies': it[4] if len(it) > 4 else '',
                     'notes': it[5] if len(it) > 5 else ''})
    return rows

LC = 'https://leetcode.com/problems/{}/'
NC = 'https://neetcode.io/problems/{}'
E, M, H = 'Easy', 'Medium', 'Hard'
FREQ = 'Frequently asked (big tech)'
HARD_T = 'Google; D. E. Shaw (harder set)'

# ---------------- DSA: NeetCode-150 core + 22 extras ----------------
dsa_spec = {
 'Arrays & Hashing': [('contains-duplicate','Contains Duplicate',E),('valid-anagram','Valid Anagram',E),('two-sum','Two Sum',E,FREQ),
   ('group-anagrams','Group Anagrams',M,FREQ),('top-k-frequent-elements','Top K Frequent Elements',M,FREQ),
   ('NC:string-encode-and-decode','Encode and Decode Strings',M),('product-of-array-except-self','Product of Array Except Self',M,FREQ),
   ('valid-sudoku','Valid Sudoku',M),('longest-consecutive-sequence','Longest Consecutive Sequence',M,FREQ),
   ('subarray-sum-equals-k','Subarray Sum Equals K',M,FREQ),('sort-colors','Sort Colors',M),('next-permutation','Next Permutation',M),
   ('first-missing-positive','First Missing Positive',H,HARD_T)],
 'Two Pointers': [('valid-palindrome','Valid Palindrome',E),('two-sum-ii-input-array-is-sorted','Two Sum II - Input Array Is Sorted',M),
   ('3sum','3Sum',M,FREQ),('container-with-most-water','Container With Most Water',M,FREQ),('trapping-rain-water','Trapping Rain Water',H,FREQ)],
 'Sliding Window': [('best-time-to-buy-and-sell-stock','Best Time to Buy and Sell Stock',E,FREQ),
   ('longest-substring-without-repeating-characters','Longest Substring Without Repeating Characters',M,FREQ),
   ('longest-repeating-character-replacement','Longest Repeating Character Replacement',M),('permutation-in-string','Permutation in String',M),
   ('minimum-window-substring','Minimum Window Substring',H,FREQ),('sliding-window-maximum','Sliding Window Maximum',H),
   ('sliding-window-median','Sliding Window Median',H,HARD_T)],
 'Stack': [('valid-parentheses','Valid Parentheses',E,FREQ),('min-stack','Min Stack',M),('evaluate-reverse-polish-notation','Evaluate Reverse Polish Notation',M),
   ('generate-parentheses','Generate Parentheses',M),('daily-temperatures','Daily Temperatures',M),('car-fleet','Car Fleet',M),
   ('largest-rectangle-in-histogram','Largest Rectangle in Histogram',H),('longest-valid-parentheses','Longest Valid Parentheses',H,HARD_T),
   ('basic-calculator','Basic Calculator',H,HARD_T)],
 'Binary Search': [('binary-search','Binary Search',E),('search-a-2d-matrix','Search a 2D Matrix',M),('koko-eating-bananas','Koko Eating Bananas',M),
   ('find-minimum-in-rotated-sorted-array','Find Minimum in Rotated Sorted Array',M),('search-in-rotated-sorted-array','Search in Rotated Sorted Array',M,FREQ),
   ('time-based-key-value-store','Time Based Key-Value Store',M),('median-of-two-sorted-arrays','Median of Two Sorted Arrays',H,FREQ),
   ('kth-smallest-element-in-a-sorted-matrix','Kth Smallest Element in a Sorted Matrix',M),('split-array-largest-sum','Split Array Largest Sum',H,HARD_T)],
 'Linked List': [('reverse-linked-list','Reverse Linked List',E,FREQ),('merge-two-sorted-lists','Merge Two Sorted Lists',E,FREQ),('linked-list-cycle','Linked List Cycle',E),
   ('reorder-list','Reorder List',M),('remove-nth-node-from-end-of-list','Remove Nth Node From End of List',M),('copy-list-with-random-pointer','Copy List with Random Pointer',M),
   ('add-two-numbers','Add Two Numbers',M,FREQ),('find-the-duplicate-number','Find the Duplicate Number',M),('lru-cache','LRU Cache',M,FREQ),
   ('merge-k-sorted-lists','Merge k Sorted Lists',H,FREQ),('reverse-nodes-in-k-group','Reverse Nodes in k-Group',H),('lfu-cache','LFU Cache',H,HARD_T)],
 'Trees': [('invert-binary-tree','Invert Binary Tree',E),('maximum-depth-of-binary-tree','Maximum Depth of Binary Tree',E),('diameter-of-binary-tree','Diameter of Binary Tree',E),
   ('balanced-binary-tree','Balanced Binary Tree',E),('same-tree','Same Tree',E),('subtree-of-another-tree','Subtree of Another Tree',E),
   ('lowest-common-ancestor-of-a-binary-search-tree','Lowest Common Ancestor of a BST',M),('binary-tree-level-order-traversal','Binary Tree Level Order Traversal',M,FREQ),
   ('binary-tree-right-side-view','Binary Tree Right Side View',M,FREQ),('count-good-nodes-in-binary-tree','Count Good Nodes in Binary Tree',M),
   ('validate-binary-search-tree','Validate Binary Search Tree',M,FREQ),('kth-smallest-element-in-a-bst','Kth Smallest Element in a BST',M),
   ('construct-binary-tree-from-preorder-and-inorder-traversal','Construct Binary Tree from Preorder and Inorder Traversal',M),
   ('binary-tree-maximum-path-sum','Binary Tree Maximum Path Sum',H,FREQ),('serialize-and-deserialize-binary-tree','Serialize and Deserialize Binary Tree',H,FREQ),
   ('binary-tree-zigzag-level-order-traversal','Binary Tree Zigzag Level Order Traversal',M),('vertical-order-traversal-of-a-binary-tree','Vertical Order Traversal of a Binary Tree',H,HARD_T)],
 'Tries': [('implement-trie-prefix-tree','Implement Trie (Prefix Tree)',M),('design-add-and-search-words-data-structure','Design Add and Search Words Data Structure',M),
   ('word-search-ii','Word Search II',H,FREQ)],
 'Heap / Priority Queue': [('kth-largest-element-in-a-stream','Kth Largest Element in a Stream',E),('last-stone-weight','Last Stone Weight',E),
   ('k-closest-points-to-origin','K Closest Points to Origin',M,FREQ),('kth-largest-element-in-an-array','Kth Largest Element in an Array',M,FREQ),
   ('task-scheduler','Task Scheduler',M),('design-twitter','Design Twitter',M),('find-median-from-data-stream','Find Median from Data Stream',H,FREQ),
   ('top-k-frequent-words','Top K Frequent Words',M),('count-of-smaller-numbers-after-self','Count of Smaller Numbers After Self',H,HARD_T)],
 'Backtracking': [('subsets','Subsets',M),('combination-sum','Combination Sum',M),('combination-sum-ii','Combination Sum II',M),('permutations','Permutations',M),
   ('subsets-ii','Subsets II',M),('word-search','Word Search',M,FREQ),('palindrome-partitioning','Palindrome Partitioning',M),
   ('letter-combinations-of-a-phone-number','Letter Combinations of a Phone Number',M),('n-queens','N-Queens',H)],
 'Graphs': [('number-of-islands','Number of Islands',M,FREQ),('max-area-of-island','Max Area of Island',M),('clone-graph','Clone Graph',M),
   ('NC:islands-and-treasure','Walls and Gates (Islands and Treasure)',M),('rotting-oranges','Rotting Oranges',M,FREQ),('pacific-atlantic-water-flow','Pacific Atlantic Water Flow',M),
   ('surrounded-regions','Surrounded Regions',M),('course-schedule','Course Schedule',M,FREQ),('course-schedule-ii','Course Schedule II',M,FREQ),
   ('NC:valid-tree','Graph Valid Tree',M),('NC:count-connected-components','Number of Connected Components in an Undirected Graph',M),
   ('redundant-connection','Redundant Connection',M),('word-ladder','Word Ladder',H,FREQ),('accounts-merge','Accounts Merge',M,FREQ),('bus-routes','Bus Routes',H,HARD_T),
   ('shortest-path-in-a-grid-with-obstacles-elimination','Shortest Path in a Grid with Obstacles Elimination',H,HARD_T)],
 'Advanced Graphs': [('reconstruct-itinerary','Reconstruct Itinerary',H),('min-cost-to-connect-all-points','Min Cost to Connect All Points',M),
   ('network-delay-time','Network Delay Time',M),('swim-in-rising-water','Swim in Rising Water',H),('NC:foreign-dictionary','Alien Dictionary',H,FREQ),
   ('cheapest-flights-within-k-stops','Cheapest Flights Within K Stops',M),('critical-connections-in-a-network','Critical Connections in a Network',H,HARD_T)],
 '1-D Dynamic Programming': [('climbing-stairs','Climbing Stairs',E),('min-cost-climbing-stairs','Min Cost Climbing Stairs',E),('house-robber','House Robber',M),
   ('house-robber-ii','House Robber II',M),('longest-palindromic-substring','Longest Palindromic Substring',M,FREQ),('palindromic-substrings','Palindromic Substrings',M),
   ('decode-ways','Decode Ways',M),('coin-change','Coin Change',M,FREQ),('maximum-product-subarray','Maximum Product Subarray',M),('word-break','Word Break',M,FREQ),
   ('longest-increasing-subsequence','Longest Increasing Subsequence',M),('partition-equal-subset-sum','Partition Equal Subset Sum',M)],
 '2-D Dynamic Programming': [('unique-paths','Unique Paths',M),('longest-common-subsequence','Longest Common Subsequence',M),
   ('best-time-to-buy-and-sell-stock-with-cooldown','Best Time to Buy and Sell Stock with Cooldown',M),('coin-change-ii','Coin Change II',M),('target-sum','Target Sum',M),
   ('interleaving-string','Interleaving String',M),('longest-increasing-path-in-a-matrix','Longest Increasing Path in a Matrix',H),('distinct-subsequences','Distinct Subsequences',H),
   ('edit-distance','Edit Distance',M,FREQ),('burst-balloons','Burst Balloons',H),('regular-expression-matching','Regular Expression Matching',H),
   ('maximal-rectangle','Maximal Rectangle',H,HARD_T),('russian-doll-envelopes','Russian Doll Envelopes',H,HARD_T)],
 'Greedy': [('maximum-subarray','Maximum Subarray',M,FREQ),('jump-game','Jump Game',M),('jump-game-ii','Jump Game II',M),('gas-station','Gas Station',M),
   ('hand-of-straights','Hand of Straights',M),('merge-triplets-to-form-target-triplet','Merge Triplets to Form Target Triplet',M),('partition-labels','Partition Labels',M),
   ('valid-parenthesis-string','Valid Parenthesis String',M),('minimum-number-of-refueling-stops','Minimum Number of Refueling Stops',H,HARD_T)],
 'Intervals': [('insert-interval','Insert Interval',M),('merge-intervals','Merge Intervals',M,FREQ),('non-overlapping-intervals','Non-overlapping Intervals',M),
   ('NC:meeting-schedule','Meeting Rooms',E),('NC:meeting-schedule-ii','Meeting Rooms II',M,FREQ),('minimum-interval-to-include-each-query','Minimum Interval to Include Each Query',H)],
 'Math & Geometry': [('rotate-image','Rotate Image',M),('spiral-matrix','Spiral Matrix',M),('set-matrix-zeroes','Set Matrix Zeroes',M),('happy-number','Happy Number',E),
   ('plus-one','Plus One',E),('powx-n','Pow(x, n)',M),('multiply-strings','Multiply Strings',M),('detect-squares','Detect Squares',M)],
 'Bit Manipulation': [('single-number','Single Number',E),('number-of-1-bits','Number of 1 Bits',E),('counting-bits','Counting Bits',E),('reverse-bits','Reverse Bits',E),
   ('missing-number','Missing Number',E),('sum-of-two-integers','Sum of Two Integers',M),('reverse-integer','Reverse Integer',M)],
 'Design': [('design-browser-history','Design Browser History',M)],
}
dsa_items = []
for cat, probs in dsa_spec.items():
    for p in probs:
        slug, title, diff = p[:3]
        link = NC.format(slug[3:]) if slug.startswith('NC:') else LC.format(slug)
        dsa_items.append((cat, title, link, diff, p[3] if len(p) > 3 else ''))
write('dsa', TOPIC, topic_rows('dsa', dsa_items))

# ---------------- System Design ----------------
SDP = 'https://github.com/donnemartin/system-design-primer'
sd = [
 ('Concept','How to approach a system design interview',SDP+'#how-to-approach-a-system-design-interview-question','Easy'),
 ('Concept','Performance vs scalability; latency vs throughput',SDP+'#performance-vs-scalability','Easy'),
 ('Concept','CAP theorem',SDP+'#cap-theorem','Medium'),
 ('Concept','Consistency patterns (weak, eventual, strong)',SDP+'#consistency-patterns','Medium'),
 ('Concept','Availability patterns (fail-over, replication)',SDP+'#availability-patterns','Medium'),
 ('Concept','DNS',SDP+'#domain-name-system','Easy'),
 ('Concept','Content delivery networks',SDP+'#content-delivery-network','Easy'),
 ('Concept','Load balancers',SDP+'#load-balancer','Medium'),
 ('Concept','Reverse proxies',SDP+'#reverse-proxy-web-server','Easy'),
 ('Concept','Application layer and microservices',SDP+'#application-layer','Medium'),
 ('Concept','Databases: RDBMS, replication, sharding, federation',SDP+'#database','Hard'),
 ('Concept','SQL vs NoSQL',SDP+'#sql-or-nosql','Medium'),
 ('Concept','Caching strategies',SDP+'#cache','Medium'),
 ('Concept','Asynchronism: message queues, back pressure',SDP+'#asynchronism','Medium'),
 ('Concept','Communication: HTTP, TCP/UDP, RPC vs REST',SDP+'#communication','Medium'),
 ('Concept','Back-of-the-envelope estimation',SDP+'#back-of-the-envelope-calculations','Medium'),
 ('Concept','Consistent hashing','https://en.wikipedia.org/wiki/Consistent_hashing','Medium'),
 ('Concept','Rate limiting algorithms','https://en.wikipedia.org/wiki/Rate_limiting','Medium'),
 ('Concept','Idempotency and retries','https://stripe.com/blog/idempotency','Medium','Stripe'),
 ('Concept','Observability: logs, metrics, traces','https://opentelemetry.io/docs/concepts/observability-primer/','Medium'),
 ('Case study','URL shortener (TinyURL), redo from scratch',SDP+'#system-design-interview-questions-with-solutions','Medium'),
 ('Case study','Pastebin',SDP+'/blob/master/solutions/system_design/pastebin/README.md','Medium'),
 ('Case study','Twitter / news feed',SDP+'/blob/master/solutions/system_design/twitter/README.md','Hard'),
 ('Case study','Web crawler',SDP+'/blob/master/solutions/system_design/web_crawler/README.md','Hard'),
 ('Case study','Rate limiter service','https://en.wikipedia.org/wiki/Token_bucket','Medium'),
 ('Case study','Key-value store (Dynamo-style)','https://www.allthingsdistributed.com/2007/10/amazons_dynamo.html','Hard','Amazon; AWS'),
 ('Case study','Chat system (WhatsApp / Slack)',SDP,'Hard','Meta; Atlassian'),
 ('Case study','Notification system',SDP,'Medium'),
 ('Case study','Payment system','https://stripe.com/blog/idempotency','Hard','Stripe; JPMorgan Chase'),
 ('Case study','Video streaming (YouTube / TikTok)',SDP,'Hard','Google; TikTok'),
 ('Case study','Ride sharing / proximity service',SDP,'Hard'),
 ('Case study','Distributed job scheduler',SDP,'Hard','Workday; Atlassian'),
]
write('system-design', TOPIC, topic_rows('sd', sd))

# ---------------- OOP & LLD ----------------
RG = 'https://refactoring.guru/design-patterns/{}'
LLD = 'https://github.com/ashishps1/awesome-low-level-design'
oop = [
 ('OOP','Classes, objects, encapsulation, abstraction','https://en.wikipedia.org/wiki/Object-oriented_programming','Easy'),
 ('OOP','Inheritance vs composition','https://en.wikipedia.org/wiki/Composition_over_inheritance','Easy'),
 ('OOP','Polymorphism and interfaces','https://en.wikipedia.org/wiki/Polymorphism_(computer_science)','Easy'),
 ('SOLID','SOLID principles','https://en.wikipedia.org/wiki/SOLID','Medium','JPMorgan Chase; Oracle; Atlassian'),
 ('OOP','UML class and sequence diagrams basics','https://en.wikipedia.org/wiki/Class_diagram','Easy'),
 ('Pattern','Singleton',RG.format('singleton'),'Easy'),
 ('Pattern','Factory Method',RG.format('factory-method'),'Easy'),
 ('Pattern','Builder',RG.format('builder'),'Easy'),
 ('Pattern','Strategy',RG.format('strategy'),'Easy','JPMorgan Chase; Oracle'),
 ('Pattern','Observer',RG.format('observer'),'Medium'),
 ('Pattern','Decorator',RG.format('decorator'),'Medium'),
 ('Pattern','Adapter',RG.format('adapter'),'Easy'),
 ('Pattern','Command',RG.format('command'),'Medium'),
 ('Pattern','State',RG.format('state'),'Medium'),
 ('Pattern','Chain of Responsibility',RG.format('chain-of-responsibility'),'Medium'),
 ('LLD problem','Parking lot',LLD,'Medium','Amazon; JPMorgan Chase'),
 ('LLD problem','LRU cache (class design)',LLD,'Medium'),
 ('LLD problem','Elevator system',LLD,'Medium','Oracle'),
 ('LLD problem','Library management system',LLD,'Easy'),
 ('LLD problem','Vending machine (State pattern)',LLD,'Medium'),
 ('LLD problem','Splitwise / expense sharing',LLD,'Medium','Atlassian'),
 ('LLD problem','Rate limiter (class design)',LLD,'Medium','Stripe'),
 ('LLD problem','Snake and ladder / chess game',LLD,'Medium'),
 ('LLD problem','Logging framework',LLD,'Medium','Oracle; Atlassian'),
 ('LLD problem','Hotel / movie ticket booking',LLD,'Hard','JPMorgan Chase'),
]
write('oop-lld', TOPIC, topic_rows('oop', oop))

# ---------------- Computer Networks ----------------
CF = 'https://www.cloudflare.com/learning/'
WP = 'https://en.wikipedia.org/wiki/'
cn = [
 ('Fundamentals','OSI model (7 layers)',CF+'ddos/glossary/open-systems-interconnection-model-osi/','Easy'),
 ('Fundamentals','TCP/IP model',WP+'Internet_protocol_suite','Easy'),
 ('Transport','TCP: handshake, flow and congestion control',WP+'Transmission_Control_Protocol','Medium'),
 ('Transport','UDP and when to use it',WP+'User_Datagram_Protocol','Easy'),
 ('Network','IP addressing, subnetting and CIDR',WP+'Classless_Inter-Domain_Routing','Medium'),
 ('Network','NAT, routing basics, BGP',WP+'Border_Gateway_Protocol','Medium'),
 ('Application','DNS resolution end to end',CF+'dns/what-is-dns/','Easy'),
 ('Application','HTTP/1.1 vs HTTP/2 vs HTTP/3 (QUIC)','https://developer.mozilla.org/en-US/docs/Web/HTTP/Overview','Medium'),
 ('Application','HTTPS and the TLS handshake',CF+'ssl/what-is-https/','Medium'),
 ('Application','WebSockets, long polling, SSE','https://developer.mozilla.org/en-US/docs/Web/API/WebSockets_API','Medium'),
 ('Application','REST vs gRPC','https://grpc.io/docs/what-is-grpc/introduction/','Medium'),
 ('Infra','Load balancing L4 vs L7',CF+'performance/what-is-load-balancing/','Medium'),
 ('Infra','CDNs and edge caching',CF+'cdn/what-is-a-cdn/','Easy'),
 ('Infra','Proxies, VPNs and firewalls',WP+'Proxy_server','Easy'),
 ('Interview','What happens when you type a URL into a browser','https://github.com/alex/what-happens-when','Medium',FREQ),
]
write('computer-networks', TOPIC, topic_rows('cn', cn))

# ---------------- Cloud (AWS-first) ----------------
AWS = 'https://aws.amazon.com/{}/'
cloud = [
 ('Foundations','Cloud computing models (IaaS/PaaS/SaaS), regions and AZs','https://aws.amazon.com/about-aws/global-infrastructure/','Easy'),
 ('Security','IAM: users, roles, policies, least privilege',AWS.format('iam'),'Medium'),
 ('Networking','VPC, subnets, security groups, NACLs',AWS.format('vpc'),'Medium'),
 ('Compute','EC2 and auto scaling',AWS.format('ec2'),'Easy'),
 ('Compute','Lambda and serverless',AWS.format('lambda'),'Medium'),
 ('Compute','Containers: ECS, EKS, Fargate',AWS.format('ecs'),'Medium'),
 ('Storage','S3: storage classes, policies, lifecycle',AWS.format('s3'),'Easy'),
 ('Database','RDS and Aurora',AWS.format('rds'),'Medium'),
 ('Database','DynamoDB: partition keys, GSIs',AWS.format('dynamodb'),'Medium','Amazon; AWS'),
 ('Integration','SQS and SNS (queues, pub/sub)',AWS.format('sqs'),'Medium'),
 ('Networking','Elastic Load Balancing',AWS.format('elasticloadbalancing'),'Easy'),
 ('Networking','Route 53 and CloudFront',AWS.format('cloudfront'),'Easy'),
 ('Operations','CloudWatch: logs, metrics, alarms',AWS.format('cloudwatch'),'Easy'),
 ('DevOps','Infrastructure as code (CloudFormation / Terraform)','https://developer.hashicorp.com/terraform/intro','Medium'),
 ('Architecture','AWS Well-Architected Framework','https://aws.amazon.com/architecture/well-architected/','Medium'),
 ('Optional cert','AWS Cloud Practitioner Essentials (free course)','https://explore.skillbuilder.aws/','Easy','','Optional certification path'),
]
write('cloud', TOPIC, topic_rows('cloud', cloud))

# ---------------- Cyber Security ----------------
PS = 'https://portswigger.net/web-security/{}'
cyber = [
 ('Foundations','CIA triad and threat modelling (STRIDE)','https://owasp.org/www-community/Threat_Modeling','Easy'),
 ('Foundations','OWASP Top 10','https://owasp.org/www-project-top-ten/','Easy'),
 ('Web','SQL injection',PS.format('sql-injection'),'Medium'),
 ('Web','Cross-site scripting (XSS)',PS.format('cross-site-scripting'),'Medium'),
 ('Web','CSRF',PS.format('csrf'),'Medium'),
 ('Web','SSRF',PS.format('ssrf'),'Medium'),
 ('Web','Authentication vulnerabilities',PS.format('authentication'),'Medium'),
 ('Web','JWT attacks and session security',PS.format('jwt'),'Medium'),
 ('Identity','OAuth 2.0 and OpenID Connect','https://oauth.net/2/','Medium'),
 ('Crypto','Symmetric vs asymmetric crypto, hashing, salting',WP+'Public-key_cryptography','Medium'),
 ('Crypto','Post-quantum cryptography basics',WP+'Post-quantum_cryptography','Medium'),
 ('Network','DDoS attacks and mitigation',CF+'ddos/what-is-a-ddos-attack/','Easy'),
 ('Network','Zero trust architecture',CF+'security/glossary/what-is-zero-trust/','Medium'),
 ('Threats','Ransomware lifecycle and defence',WP+'Ransomware','Easy'),
 ('Threats','Supply-chain attacks',WP+'Supply_chain_attack','Medium'),
 ('Frameworks','MITRE ATT&CK','https://attack.mitre.org/','Medium'),
 ('Frameworks','NIST Cybersecurity Framework','https://www.nist.gov/cyberframework','Easy'),
 ('AppSec','Secure SDLC and DevSecOps (SAST, DAST, SCA)','https://owasp.org/www-project-samm/','Medium'),
 ('Cloud','Cloud security: shared responsibility, misconfigurations','https://aws.amazon.com/compliance/shared-responsibility-model/','Medium'),
 ('AI security','OWASP Top 10 for LLM applications (prompt injection)','https://owasp.org/www-project-top-10-for-large-language-model-applications/','Medium'),
]
write('cyber-security', TOPIC, topic_rows('cyber', cyber))

# ---------------- GenAI & Trends ----------------
genai = [
 ('Topic','How transformers and LLMs work','https://jalammar.github.io/illustrated-transformer/','Medium'),
 ('Topic','Prompt engineering','https://docs.claude.com/en/docs/build-with-claude/prompt-engineering/overview','Easy'),
 ('Topic','Tool use / function calling','https://docs.claude.com/en/docs/agents-and-tools/tool-use/overview','Medium'),
 ('Topic','Building effective agents','https://www.anthropic.com/engineering/building-effective-agents','Medium'),
 ('Topic','Model Context Protocol (MCP)','https://modelcontextprotocol.io/','Medium'),
 ('Topic','RAG: retrieval-augmented generation',WP+'Retrieval-augmented_generation','Medium'),
 ('Topic','Embeddings and vector search (pgvector)','https://github.com/pgvector/pgvector','Medium'),
 ('Topic','Agent orchestration with LangGraph','https://langchain-ai.github.io/langgraph/','Medium'),
 ('Topic','Evaluations for LLM apps','https://docs.claude.com/en/docs/test-and-evaluate/develop-tests','Medium'),
 ('Topic','LLM observability (Langfuse)','https://langfuse.com/docs','Medium'),
 ('Topic','Fine-tuning and LoRA (PEFT)','https://huggingface.co/docs/peft/index','Hard'),
 ('Topic','Running local models (Ollama)','https://github.com/ollama/ollama','Easy'),
]
write('genai-trends', TOPIC, topic_rows('ai', genai))

# ---------------- SQL (from scratch; ~30-60 min each) ----------------
PG = 'https://www.postgresql.org/docs/current/'
LC = 'https://leetcode.com/problems/'
sql = [
 ('Basics','SELECT, WHERE, ORDER BY, LIMIT (SQLBolt lessons 1-4)','https://sqlbolt.com/lesson/select_queries_introduction','Easy'),
 ('Basics','Practice: Recyclable and Low Fat Products',LC+'recyclable-and-low-fat-products/','Easy'),
 ('Basics','NULLs and three-valued logic (IS NULL, COALESCE)',PG+'functions-comparison.html','Easy'),
 ('Basics','Practice: Find Customer Referee',LC+'find-customer-referee/','Easy'),
 ('Joins','INNER, LEFT and self joins (SQLBolt lessons 6-7)','https://sqlbolt.com/lesson/select_queries_with_joins','Easy'),
 ('Joins','Practice: Combine Two Tables',LC+'combine-two-tables/','Easy'),
 ('Joins','Practice: Customers Who Never Order (anti-join)',LC+'customers-who-never-order/','Easy'),
 ('Joins','Practice: Employees Earning More Than Their Managers (self join)',LC+'employees-earning-more-than-their-managers/','Easy'),
 ('Aggregation','GROUP BY, HAVING and aggregate functions',PG+'tutorial-agg.html','Easy'),
 ('Aggregation','Practice: Duplicate Emails',LC+'duplicate-emails/','Easy'),
 ('Aggregation','Practice: Confirmation Rate',LC+'confirmation-rate/','Medium'),
 ('Subqueries & CTEs','Subqueries and CTEs (WITH)',PG+'queries-with.html','Medium'),
 ('Subqueries & CTEs','Practice: Second Highest Salary',LC+'second-highest-salary/','Medium',FREQ),
 ('Subqueries & CTEs','Practice: Department Highest Salary',LC+'department-highest-salary/','Medium'),
 ('Window functions','Window functions: ROW_NUMBER, RANK, LAG/LEAD, running totals',PG+'tutorial-window.html','Medium'),
 ('Window functions','Practice: Rank Scores',LC+'rank-scores/','Medium'),
 ('Window functions','Practice: Consecutive Numbers',LC+'consecutive-numbers/','Medium'),
 ('Window functions','Practice: Restaurant Growth (moving average)',LC+'restaurant-growth/','Medium'),
 ('Window functions','Practice: Department Top Three Salaries',LC+'department-top-three-salaries/','Hard',FREQ),
 ('Design','Keys, constraints and normalization (1NF-3NF)',WP+'Database_normalization','Medium'),
 ('Design','Transactions, ACID and isolation levels',PG+'transaction-iso.html','Medium'),
 ('Performance','How indexes work (B-tree anatomy)','https://use-the-index-luke.com/sql/anatomy','Medium'),
 ('Performance','Composite indexes and column order','https://use-the-index-luke.com/sql/where-clause/the-equals-operator/concatenated-keys','Medium'),
 ('Performance','Reading query plans: EXPLAIN and EXPLAIN ANALYZE',PG+'using-explain.html','Medium'),
 ('Performance','Practice: Trips and Users (capstone)',LC+'trips-and-users/','Hard'),
]
write('sql', TOPIC, topic_rows('sql', sql))

# ---------------- Settings ----------------
timetable = {'Mon': [['14:00', '18:00']], 'Wed': [['09:00', '13:00']], 'Thu': [['09:00', '13:00']], 'Fri': [['09:00', '13:00']]}
settings = [
 ('start_date','2026-12-14'),('phase1_end','2027-02-28'),('phase2_end','2027-05-30'),('target_date','2027-08-22'),
 ('maintenance_end','2027-11-30'),('hours_budget','14.5'),('maintenance_hours','5'),('bonus_hours','4'),
 ('parttime_status','none'),('timetable_json',json.dumps(timetable)),('breaks_json','[]'),('last_replan','2026-12-11'),
]
write('settings', ['key','value'], [{'key':k,'value':v} for k,v in settings])

# ---------------- Weekly Plan: week 1 (14-20 Dec 2026) ----------------
# 14.5h core = 870 min: DSA 300, SD+OOP 180, CN/Cloud 150, GenAI 90, Prof networking 60, Cyber 60, Review 30
# Bonus (part-time none): 240 min.
plan = [
 # date, day, block, track, item_tab, item_id, title, est_min, bonus
 ('2026-12-14','Mon','10:00-11:30','DSA','DSA','dsa-001','Contains Duplicate + Valid Anagram (hashing warm-up)',90,False),
 ('2026-12-14','Mon','19:00-20:00','Computer Networks','Computer Networks','cn-001','OSI model (7 layers)',60,False),
 ('2026-12-15','Tue','09:30-11:00','DSA','DSA','dsa-003','Two Sum + Group Anagrams',90,False),
 ('2026-12-15','Tue','11:15-12:45','OOP & LLD','OOP & LLD','oop-001','OOP basics: encapsulation and abstraction',90,False),
 ('2026-12-15','Tue','14:00-15:30','GenAI & Trends','GenAI & Trends','ai-001','How transformers and LLMs work',90,False),
 ('2026-12-15','Tue','16:00-16:30','Cyber Security','Cyber News','','Read this week\'s cyber news digest',30,False),
 ('2026-12-16','Wed','15:00-16:00','DSA','DSA','dsa-005','Top K Frequent Elements',60,False),
 ('2026-12-17','Thu','15:00-16:30','System Design','System Design','sd-001','How to approach a system design interview',90,False),
 ('2026-12-18','Fri','15:00-16:30','Cloud','Cloud','cloud-001','Cloud models, regions and AZs',90,False),
 ('2026-12-19','Sat','10:00-11:00','DSA','DSA','dsa-007','Product of Array Except Self',60,False),
 ('2026-12-19','Sat','11:30-12:00','Cyber Security','Cyber Security','cyber-001','CIA triad and threat modelling',30,False),
 ('2026-12-20','Sun','10:00-11:00','Professional Networking','Networking (People)','','Update LinkedIn; message 3 engineers at target companies',60,False),
 ('2026-12-20','Sun','11:30-12:00','Review','Weekly Review','','Weekly review: tick off, note blockers',30,False),
 ('2026-12-16','Wed','19:00-20:00','DSA','DSA','dsa-002','Bonus: re-solve Valid Anagram without hints',60,True),
 ('2026-12-17','Thu','19:00-20:30','Computer Networks','Computer Networks','cn-002','Bonus: TCP/IP model',90,True),
 ('2026-12-19','Sat','14:00-15:30','OOP & LLD','OOP & LLD','oop-002','Bonus: Inheritance vs composition',90,True),
]
rows = []
for n,(d,day,block,track,tab,iid,title,est,bonus) in enumerate(plan,1):
    rows.append({'task_id':f'w20261214-{n}','week_start':'2026-12-14','date':d,'day':day,'block':block,'track':track,
                 'item_tab':tab if iid else '','item_id':iid,'title':title,'est_min':est,'status':'To do',
                 'bonus':'TRUE' if bonus else 'FALSE','notes':''})
write('weekly-plan', ['task_id','week_start','date','day','block','track','item_tab','item_id','title','est_min','status','bonus','notes'], rows)

# ---------------- Cyber News (verified, sources) ----------------
news = [
 ('2026-12-09','Microsoft Patch Tuesday fixes a record 1,329 flaws','Microsoft','Vulnerability / patching',
  'Critical Azure API Management authorization flaw (CVE-2026-139934, CVSS 9.8): patch cadence and prioritising by severity matters',
  'https://thehackernews.com/2026/12/microsoft-patches-record-1329-security.html'),
 ('2026-12-08','Microsoft Exchange XSS/spoofing 0-day actively exploited','Microsoft Exchange Server','Zero-day / XSS',
  'CVE-2026-145693: XSS in Outlook on the web lets attackers act in the victim\'s mail session; apply mitigations fast',
  'https://thehackernews.com/2026/12/weekly-recap-exchange-0-day-iphone.html'),
 ('2026-12-05','Hackers exploit 10 Veeam and OpenEMR vulnerabilities','Veeam; OpenEMR users','Exploited vulnerabilities',
  'Backup and healthcare systems are prime ransomware targets; patch internet-facing apps first',
  'https://www.originbrief.app/en/reports/cybersecurity-threats/2026-12-07/weekly'),
 ('2026-12-04','Unpatched Zimbra flaw keeps mailbox access after password resets','Zimbra','Persistence / session abuse',
  'A password reset alone is not remediation; revoke sessions and tokens too',
  'https://www.originbrief.app/en/reports/cybersecurity-threats/2026-12-07/weekly'),
 ('2026-11-30','CISA alert on ARTEX and agentic offensive frameworks','Multiple sectors','AI-driven attacks',
  'Attackers are automating intrusion with AI agents; defence needs faster detection and response',
  'https://www.originbrief.app/en/reports/cybersecurity-threats/2026-12-07/weekly'),
]
write('cyber-news', ['date','title','org','attack_type','lesson','source_url'],
      [dict(zip(['date','title','org','attack_type','lesson','source_url'], n)) for n in news])

# ---------------- Companies ----------------
companies = [
 ('Amazon','Online assessment then a loop of coding, system design and behavioural rounds','DSA, system design, Leadership Principles stories'),
 ('AWS','Same process as Amazon','Distributed systems, cloud depth, Leadership Principles'),
 ('Google','Phone screen then onsite coding rounds, plus design at higher levels','Strong DSA (harder problems), Googleyness'),
 ('Microsoft','Screen then a loop of coding and design rounds','DSA, OOP design, collaboration'),
 ('Meta','Coding rounds, system design and behavioural','Fast, clean DSA; product-scale design'),
 ('Atlassian','Coding, code design (LLD), system design, values interview','LLD and clean code, Atlassian values'),
 ('Oracle','Coding and design rounds, varies by team','DSA, OOP/LLD, databases'),
 ('Qualcomm','Technical rounds, varies by team','DSA, C/C++ or systems fundamentals, OS and networking'),
 ('D. E. Shaw','Online test then several technical rounds','Hard DSA, maths and puzzles, CS fundamentals'),
 ('JPMorgan Chase','Online assessment, coding and design, behavioural','DSA, Java/OOP and LLD, system design'),
 ('Stripe','Practical coding, bug squash, integration and design rounds','Practical coding, API design, idempotency'),
 ('Workday','Coding and design rounds','DSA, OOP, system design'),
 ('LinkedIn','Coding, system design, behavioural','DSA, design at scale'),
 ('Intercom','Practical coding and product-minded design','Practical engineering, Ruby/JS-style pragmatism'),
 ('TikTok','Several coding rounds and design','Strong DSA, system design for scale'),
]
write('companies', ['company','interview_format','focus','status','notes'],
      [{'company':c,'interview_format':f,'focus':fo,'status':'To do','notes':'General pattern; verify on the careers page before applying'} for c,f,fo in companies])

# ---------------- Empty tabs (headers only) ----------------
write('msc', ['module','assessment','type','due_date','weight','status'], [])
write('part-time', ['date','start','end','notes'], [])
write('networking-people', ['name','company','role','where_met','last_contact','next_step','next_date'], [])
write('weekly-review', ['week_start','planned_min','done_min','by_track_json','notes'], [])

print('DSA', len(dsa_items), 'SD', len(sd), 'OOP', len(oop), 'CN', len(cn), 'Cloud', len(cloud), 'Cyber', len(cyber), 'GenAI', len(genai))
