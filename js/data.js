window.GHOST_DATA = {
  "offsec": [
    {
      "id": "nmap",
      "title": "Nmap",
      "order": 1,
      "icon": "fa-network-wired",
      "defaultOpen": true,
      "commands": [
        {
          "id": "nmap-quick",
          "title": "Quick Scan - Top Ports + Version",
          "description": "Fast service detection on the most common ports.",
          "command": "nmap -sV -sC -T4 example.com -oA nmap-quick"
        },
        {
          "id": "nmap-web-ports",
          "title": "Web Port Scan",
          "description": "Common web and app ports with version detection.",
          "command": "nmap -sV -sC -p 80,443,8000,8080,8443,8888,3000,5000,9000 example.com -oA web-ports"
        },
        {
          "id": "nmap-full",
          "title": "Full Port Scan",
          "description": "All TCP ports with aggressive timing and OS/service detection.",
          "command": "nmap -p- --min-rate 1000 -T4 -A example.com -oA fullscan"
        },
        {
          "id": "nmap-http-scripts",
          "title": "HTTP Enumeration Scripts",
          "description": "NSE scripts for titles, headers, methods, and tech fingerprinting.",
          "command": "nmap -p 80,443 --script=http-title,http-headers,http-methods,http-server-header,http-enum -oA http-enum example.com"
        },
        {
          "id": "nmap-ssl-scan",
          "title": "SSL/TLS Analysis",
          "description": "Certificate details, cipher enumeration, and known SSL issues.",
          "command": "nmap -p 443 --script ssl-cert,ssl-enum-ciphers,ssl-heartbleed -oA ssl-scan example.com"
        },
        {
          "id": "naabu-nmap",
          "title": "Naabu \u2192 Nmap Service Scan",
          "description": "Port discovery with Naabu, then Nmap service/script scan on hits.",
          "command": "naabu -host example.com -c 50 -nmap-cli 'nmap -sV -sC' -o naabu-full.txt"
        },
        {
          "id": "masscan",
          "title": "Masscan - Full Range",
          "description": "High-speed full TCP range scan. Follow up open ports with Nmap.",
          "command": "masscan -p0-65535 example.com --rate 100000 -oG masscan-results.txt"
        }
      ]
    },
    {
      "id": "nuclei",
      "title": "Nuclei",
      "order": 2,
      "icon": "fa-radiation",
      "defaultOpen": true,
      "commands": [
        {
          "id": "nuclei-single",
          "title": "Single Target - All Templates",
          "description": "Run the full Nuclei template set against one URL.",
          "command": "nuclei -u https://example.com -o nuclei-single.txt"
        },
        {
          "id": "nuclei-severity",
          "title": "Critical & High Only",
          "description": "Filter findings to critical and high severity.",
          "command": "nuclei -u https://example.com -severity critical,high -o nuclei-critical.txt"
        },
        {
          "id": "nuclei-panels",
          "title": "Panels / Default Login / Exposure",
          "description": "Focused scan for admin panels, default creds, and exposed services.",
          "command": "nuclei -u https://example.com -tags panel,default-login,exposure,misconfig -severity medium,high,critical -o nuclei-panels.txt"
        },
        {
          "id": "nuclei-tags",
          "title": "Tagged Templates (CVE / Exposure)",
          "description": "Focused scan using cve, exposure, and misconfig tags.",
          "command": "nuclei -u https://example.com -tags cve,exposure,misconfig -o nuclei-tagged.txt"
        },
        {
          "id": "nuclei-list",
          "title": "Scan URL List",
          "description": "Run Nuclei against a list of live URLs from recon output.",
          "command": "cat alive-urls.txt | nuclei -t nuclei-templates/ -severity medium,high,critical -c 50 -o nuclei-results.txt"
        },
        {
          "id": "nuclei-cors",
          "title": "CORS Misconfiguration Templates",
          "description": "CORS-specific templates across a list of live hosts.",
          "command": "cat example.coms.txt | httpx -silent | nuclei -t nuclei-templates/vulnerabilities/cors/ -o cors_results.txt"
        }
      ]
    },
    {
      "id": "web-recon",
      "title": "Web Recon",
      "order": 3,
      "icon": "fa-spider",
      "defaultOpen": true,
      "commands": [
        {
          "id": "httpx-single",
          "title": "Httpx - Single Target",
          "description": "Probe a URL for status, title, tech stack, and IP.",
          "command": "httpx -u https://example.com -title -tech-detect -status-code -server -ip -follow-redirects -o httpx-out.txt"
        },
        {
          "id": "httpx-ip",
          "title": "Httpx - Probe External IP",
          "description": "Check an IP for live web services on common ports (C2/panel triage).",
          "command": "echo example.com | httpx -ip -title -tech-detect -status-code -server -ports 80,443,8080,8443,8000,8888 -o ip-probe.txt"
        },
        {
          "id": "curl-headers",
          "title": "curl - Response Headers",
          "description": "Quick header grab for server, redirects, and security headers.",
          "command": "curl -sI https://example.com"
        },
        {
          "id": "curl-follow",
          "title": "curl - Follow Redirect Chain",
          "description": "Trace redirect chain and final response headers.",
          "command": "curl -sIL https://example.com"
        },
        {
          "id": "gobuster-dir",
          "title": "Gobuster - Directory Brute Force",
          "description": "Discover hidden directories and files on a web server.",
          "command": "gobuster dir -u https://example.com -w /usr/share/wordlists/seclists/Discovery/Web-Content/raft-medium-directories.txt -x php,html,js,txt,bak -t 50 -o gobuster-dirs.txt"
        },
        {
          "id": "gobuster-vhost",
          "title": "Gobuster - Vhost Discovery",
          "description": "Brute force virtual hosts on the same IP.",
          "command": "gobuster vhost -u https://example.com -w /usr/share/wordlists/seclists/Discovery/DNS/subdomains-top1million-5000.txt -t 50 -o gobuster-vhosts.txt"
        }
      ]
    },
    {
      "id": "full-scans",
      "title": "Full Scans & Pipelines",
      "order": 4,
      "icon": "fa-layer-group",
      "commands": [
        {
          "id": "web-recon-pipeline",
          "title": "Web Recon Pipeline",
          "description": "Port scan \u2192 probe live hosts \u2192 directory brute \u2192 Nuclei.",
          "command": "nmap -sV -p 80,443,8080,8443 example.com -oG - | awk '/Status: Open/{print $2}' | httpx -silent -o alive.txt && gobuster dir -u https://example.com -w /usr/share/wordlists/seclists/Discovery/Web-Content/raft-medium-directories.txt -q -o gobuster.txt && nuclei -l alive.txt -severity critical,high -o nuclei.txt"
        },
        {
          "id": "httpx-nuclei",
          "title": "Httpx \u2192 Nuclei Sweep",
          "description": "Probe hosts for live web services, then Nuclei scan.",
          "command": "cat targets.txt | httpx -silent -status-code -title -tech-detect -o alive.txt && nuclei -l alive.txt -severity critical,high,medium -c 40 -o nuclei-sweep.txt"
        },
        {
          "id": "nmap-httpx-nuclei",
          "title": "Nmap \u2192 Httpx \u2192 Nuclei",
          "description": "Port scan an IP, probe web ports, then vulnerability scan.",
          "command": "nmap -sV -p 80,443,8080,8443 example.com -oG - | awk '/Status: Open/{print $2}' | httpx -silent -o alive.txt && nuclei -l alive.txt -tags panel,exposure,cve -severity high,critical -o nuclei.txt"
        }
      ]
    },
    {
      "id": "sensitive",
      "title": "Sensitive Data & Panels",
      "order": 5,
      "icon": "fa-eye",
      "commands": [
        {
          "id": "git-detection",
          "title": "Git Repository Detection",
          "description": "Probe hosts for exposed .git directories.",
          "command": "echo https://example.com | httpx -path \"/.git/\" -mc 200 -location -ms \"Index of\" -probe"
        },
        {
          "id": "s3-buckets",
          "title": "AWS S3 Bucket Finder",
          "description": "Scan for S3 buckets associated with the target domain.",
          "command": "s3scanner scan -d example.com"
        },
        {
          "id": "api-keys",
          "title": "API Key Finder (JS)",
          "description": "Search JavaScript files for exposed keys and tokens.",
          "command": "cat allurls.txt | grep -E \"\\.js$\" | httpx -mc 200 -content-type | grep -E \"application/javascript|text/javascript\" | cut -d' ' -f1 | xargs -I% curl -s % | grep -E \"(API_KEY|api_key|apikey|secret|token|password)\""
        },
        {
          "id": "sensitive-files",
          "title": "Sensitive File Detection",
          "description": "Grep collected URLs for sensitive file extensions.",
          "command": "cat allurls.txt | grep -E \"\\.xls|\\.xml|\\.xlsx|\\.json|\\.pdf|\\.sql|\\.doc|\\.docx|\\.pptx|\\.txt|\\.zip|\\.tar\\.gz|\\.tgz|\\.bak|\\.7z|\\.rar|\\.log|\\.cache|\\.secret|\\.db|\\.backup|\\.yml|\\.gz|\\.config|\\.csv|\\.yaml|\\.md|\\.md5\""
        }
      ]
    },
    {
      "id": "urls",
      "title": "URL Collection",
      "order": 6,
      "icon": "fa-link",
      "commands": [
        {
          "id": "gau-urls",
          "title": "GAU URL Collection",
          "description": "Collect historical URLs with gau and filter for parameters.",
          "command": "echo example.com | gau --mc 200 | urldedupe > urls.txt"
        },
        {
          "id": "katana-passive",
          "title": "Katana - Passive URL Collection",
          "description": "Collect URLs from passive sources via katana.",
          "command": "katana -u https://example.com -d 5 -ps -pss waybackarchive,commoncrawl,alienvault -kf -jc -fx -ef woff,css,png,svg,jpg,woff2,jpeg,gif,svg -o allurls.txt"
        },
        {
          "id": "katana-gau",
          "title": "Katana + GAU Combined",
          "description": "Multi-source URL collection and deduplication.",
          "command": "echo example.com | gau --mc 200 | urldedupe > urls.txt && katana -u https://example.com -d 5 -o katana-urls.txt"
        }
      ]
    },
    {
      "id": "subdomain",
      "title": "Subdomain Enumeration",
      "order": 7,
      "icon": "fa-sitemap",
      "commands": [
        {
          "id": "subfinder-basic",
          "title": "Subfinder - Basic Discovery",
          "description": "Recursive subdomain enumeration with subfinder.",
          "command": "subfinder -d example.com -all -recursive > subexample.com.txt"
        },
        {
          "id": "httpx-filter",
          "title": "Httpx - Live Subdomain Filter",
          "description": "Filter discovered subdomains to alive hosts on common web ports.",
          "command": "cat subexample.com.txt | httpx -ports 80,443,8080,8000,8888 -threads 200 -o subexample.coms_alive.txt"
        },
        {
          "id": "gobuster-dns",
          "title": "Gobuster - DNS Subdomain Enum",
          "description": "Enumerate subdomains via DNS brute force.",
          "command": "gobuster dns -d example.com -w /usr/share/wordlists/seclists/Discovery/DNS/subdomains-top1million-110000.txt -t 50 -o gobuster-dns.txt"
        },
        {
          "id": "subzy-check",
          "title": "Subzy - Takeover Check",
          "description": "Check for subdomain takeover vulnerabilities.",
          "command": "subzy run --targets subexample.coms.txt --concurrency 100 --hide_fails --verify_ssl"
        }
      ]
    },
    {
      "id": "xss",
      "title": "XSS Testing",
      "order": 8,
      "icon": "fa-code",
      "commands": [
        {
          "id": "xss-pipeline",
          "title": "XSS Hunting Pipeline",
          "description": "URL collection \u2192 parameter filter \u2192 reflected XSS check.",
          "command": "echo https://example.com/ | gau | gf xss | uro | Gxss | kxss | tee xss_output.txt"
        },
        {
          "id": "dalfox-xss",
          "title": "Dalfox Scan",
          "description": "Scan parameterized URLs with Dalfox and blind XSS callback.",
          "command": "cat xss_params.txt | dalfox pipe --blind https://your-collaborator-url --waf-bypass --silence"
        },
        {
          "id": "stored-xss",
          "title": "Stored XSS - Form Endpoints",
          "description": "Nuclei XSS templates against auth-related endpoints.",
          "command": "cat urls.txt | grep -E \"(login|signup|register|forgot|password|reset)\" | httpx -silent | nuclei -t nuclei-templates/vulnerabilities/xss/ -severity critical,high"
        }
      ]
    },
    {
      "id": "lfi",
      "title": "LFI Testing",
      "order": 9,
      "icon": "fa-file-code",
      "commands": [
        {
          "id": "lfi-method",
          "title": "LFI with FFuF",
          "description": "Parameter fuzzing for local file inclusion using ffuf.",
          "command": "echo \"https://example.com/\" | gau | gf lfi | uro | sed 's/=.*/=/' | qsreplace \"FUZZ\" | sort -u | xargs -I{} ffuf -u {} -w payloads/lfi.txt -c -mr \"root:(x|\\*|\\$[^\\:]*):0:0:\" -v"
        }
      ]
    },
    {
      "id": "cors",
      "title": "CORS Testing",
      "order": 10,
      "icon": "fa-globe",
      "commands": [
        {
          "id": "cors-check",
          "title": "Manual CORS Check",
          "description": "Send a cross-origin request and inspect response headers.",
          "command": "curl -H \"Origin: http://example.com\" -I https://example.com/wp-json/"
        },
        {
          "id": "corscanner",
          "title": "CORScanner",
          "description": "Automated CORS misconfiguration scanner.",
          "command": "python3 CORScanner.py -u https://example.com -d -t 10"
        },
        {
          "id": "cors-reflection",
          "title": "Origin Reflection Test",
          "description": "Test whether the server reflects arbitrary origins in ACAO header.",
          "command": "curl -H \"Origin: https://evil.com\" -I https://example.com/api/data | grep -i \"access-control-allow-origin: https://evil.com\""
        }
      ]
    },
    {
      "id": "ffuf",
      "title": "FFuF",
      "order": 11,
      "icon": "fa-bolt",
      "commands": [
        {
          "id": "ffuf-lfi",
          "title": "LFI - Request File",
          "description": "Bruteforce LFI using a saved HTTP request file.",
          "command": "ffuf -request lfi -request-proto https -w /usr/share/wordlists/offensive-payloads/LFI-payload.txt -c -mr \"root:\""
        },
        {
          "id": "ffuf-xss",
          "title": "XSS - Request File",
          "description": "Bruteforce XSS using a saved HTTP request file.",
          "command": "ffuf -request xss -request-proto https -w /usr/share/wordlists/xss-payloads.txt -c -mr \"<script>alert('XSS')</script>\""
        }
      ]
    },
    {
      "id": "parameters",
      "title": "Parameter Discovery",
      "order": 12,
      "icon": "fa-cogs",
      "commands": [
        {
          "id": "arjun-passive",
          "title": "Arjun - Passive",
          "description": "Passive parameter discovery with Arjun.",
          "command": "arjun -u https://example.com/endpoint.php -oT arjun_output.txt -t 10 --rate-limit 10 --passive -m GET,POST --headers \"User-Agent: Mozilla/5.0\""
        },
        {
          "id": "arjun-wordlist",
          "title": "Arjun - Wordlist",
          "description": "Active parameter discovery with a custom wordlist.",
          "command": "arjun -u https://example.com/endpoint.php -oT arjun_output.txt -m GET,POST -w /usr/share/wordlists/seclists/Discovery/Web-Content/burp-parameter-names.txt -t 10 --rate-limit 10"
        }
      ]
    },
    {
      "id": "javascript",
      "title": "JavaScript Analysis",
      "order": 13,
      "icon": "fa-js",
      "commands": [
        {
          "id": "js-hunting",
          "title": "JS File Collection + Nuclei",
          "description": "Crawl for JS files and scan with exposure templates.",
          "command": "echo example.com | katana -d 5 | grep -E \"\\.js$\" | nuclei -t nuclei-templates/http/exposures/ -c 30"
        },
        {
          "id": "js-analysis",
          "title": "JS File Nuclei Scan",
          "description": "Run Nuclei exposure templates against collected JS URLs.",
          "command": "cat alljs.txt | nuclei -t nuclei-templates/http/exposures/"
        }
      ]
    },
    {
      "id": "wordpress",
      "title": "WordPress",
      "order": 14,
      "icon": "fa-wordpress",
      "commands": [
        {
          "id": "wpscan",
          "title": "WPScan - Aggressive",
          "description": "Enumerate users, plugins, and themes with aggressive plugin detection.",
          "command": "wpscan --url https://example.com --disable-tls-checks --api-token YOUR_TOKEN -e at -e ap -e u --enumerate ap --plugins-detection aggressive --force"
        }
      ]
    },
    {
      "id": "shodan",
      "title": "Shodan Dorks",
      "order": 15,
      "icon": "fa-search",
      "commands": [
        {
          "id": "shodan-ssl",
          "title": "SSL Certificate Search",
          "description": "Find hosts with certificates issued for the target domain.",
          "command": "Ssl.cert.subject.CN:\"example.com\" 200"
        },
        {
          "id": "shodan-ip",
          "title": "Shodan - IP Lookup",
          "description": "Look up services and banners on a known external IP.",
          "command": "ip:example.com"
        }
      ]
    }
  ],
  "dfir": [
    {
      "id": "kape",
      "title": "KAPE",
      "order": 1,
      "icon": "fa-box-archive",
      "defaultOpen": true,
      "commands": [
        {
          "id": "kape-triage",
          "title": "SANS Triage Collection",
          "description": "Rapid artifact collection using the !SANS_Triage target.",
          "command": "kape.exe --tsource C: --tdest C:\\kape_out --target !SANS_Triage"
        },
        {
          "id": "kape-triage-vhdx",
          "title": "SANS Triage \u2192 VHDX Container",
          "description": "Package triage into a VHDX to preserve NTFS timestamps and ADS during transfer.",
          "command": "kape.exe --tsource C: --tdest C:\\kape_out --target !SANS_Triage --vhdx HOSTNAME"
        },
        {
          "id": "kape-triage-remote",
          "title": "SANS Triage \u2192 Network Share",
          "description": "Collect triage artifacts directly to a UNC path or external drive.",
          "command": "kape.exe --tsource C: --tdest \\\\share\\evidence\\HOSTNAME --target !SANS_Triage --vhdx HOSTNAME"
        },
        {
          "id": "kape-ezparser",
          "title": "Collect + Parse with EZTools",
          "description": "Run triage collection then execute !EZParser modules on the collected artifacts.",
          "command": "kape.exe --tsource C: --tdest C:\\kape_out --target !SANS_Triage --mdest C:\\kape_parsed --module !EZParser"
        },
        {
          "id": "kape-focused",
          "title": "Fast Targeted Pull (Logs + Hives + $J)",
          "description": "Quick pull of event logs, registry hives, and USN journal when full triage is too heavy.",
          "command": "kape.exe --tsource C: --tdest C:\\kape_out --target EventLogs,RegistryHives,$J"
        },
        {
          "id": "kape-target-list",
          "title": "List Available Targets",
          "description": "Show installed KAPE targets before running a collection.",
          "command": "kape.exe --tsource C: --tdest C:\\kape_out --target list"
        }
      ]
    },
    {
      "id": "velociraptor",
      "title": "Velociraptor",
      "order": 2,
      "icon": "fa-feather",
      "commands": [
        {
          "id": "velo-pslist",
          "title": "Running Processes (VQL)",
          "description": "List active processes with command lines and executable paths.",
          "command": "SELECT Pid, Ppid, Name, CommandLine, Username, Exe FROM pslist()"
        },
        {
          "id": "velo-netstat",
          "title": "Network Connections (VQL)",
          "description": "Active sockets, listening ports, and owning processes.",
          "command": "SELECT Pid, Name, Laddr, Lport, Raddr, Rport, Status FROM netstat()"
        },
        {
          "id": "velo-authenticode",
          "title": "Unsigned Binaries in AppData (VQL)",
          "description": "Find executables under user AppData lacking a trusted Authenticode signature.",
          "command": "SELECT FullPath, Authenticode.Trusted FROM foreach(row={SELECT FullPath FROM glob(globs='C:/Users/**/AppData/**/*.exe')}, query={SELECT FullPath, authenticode(filename=FullPath) AS Authenticode FROM scope()}) WHERE Authenticode.Trusted != 'trusted'"
        },
        {
          "id": "velo-collect",
          "title": "Collect KAPE Triage (VQL)",
          "description": "Run the built-in KapeFiles target artifact collection.",
          "command": "SELECT * FROM Artifact.Windows.KapeFiles.Targets(KapeTriage='Y')"
        },
        {
          "id": "velo-offline",
          "title": "Standalone CLI Artifact Collection",
          "description": "Collect triage locally to a ZIP without a Velociraptor server.",
          "command": "velociraptor.exe artifacts collect Windows.KapeFiles.Targets --args KapeTriage=Y --output C:\\triage\\HOSTNAME_triage.zip"
        }
      ]
    },
    {
      "id": "live-triage",
      "title": "Windows Live Triage",
      "order": 3,
      "icon": "fa-bolt",
      "commands": [
        {
          "id": "sysinternals-autoruns",
          "title": "Autorunsc - Persistence Sweep",
          "description": "Dump all autostart entries with hashes and signature verification to CSV.",
          "command": "autorunsc64.exe -accepteula -a * -c -h -s -v -nobanner > C:\\triage\\autoruns.csv"
        },
        {
          "id": "sysinternals-sigcheck",
          "title": "Sigcheck - Unsigned Executables",
          "description": "Recursively scan user directories for unsigned PE files.",
          "command": "sigcheck64.exe -accepteula -u -e -s -c -nobanner C:\\Users > C:\\triage\\unsigned.csv"
        },
        {
          "id": "sysinternals-tcpvcon",
          "title": "TCPVcon - Active Connections",
          "description": "Snapshot all TCP/UDP connections and owning processes to CSV.",
          "command": "tcpvcon64.exe -accepteula -a -c -nobanner > C:\\triage\\netconns.csv"
        },
        {
          "id": "sysinternals-procdump",
          "title": "ProcDump - Full Process Memory",
          "description": "Dump full memory of a suspicious PID for offline analysis or string extraction.",
          "command": "procdump64.exe -accepteula -ma <PID> C:\\triage\\proc_<PID>.dmp"
        },
        {
          "id": "sysinternals-streams",
          "title": "Streams - Alternate Data Streams",
          "description": "Inspect NTFS Alternate Data Streams (including Zone.Identifier / MotW).",
          "command": "streams64.exe -accepteula -s C:\\Users\\<user>\\Downloads"
        },
        {
          "id": "ps-procs",
          "title": "PowerShell - Processes & Command Lines",
          "description": "Built-in live process snapshot with PPID, command line, and path.",
          "command": "Get-CimInstance Win32_Process | Select-Object CreationDate,ProcessId,ParentProcessId,Name,ExecutablePath,CommandLine | Export-Csv C:\\triage\\processes.csv -NoTypeInformation"
        },
        {
          "id": "ps-hash",
          "title": "PowerShell - SHA256 File Hash",
          "description": "Compute SHA256 hash of a suspect file or evidence container.",
          "command": "Get-FileHash -Algorithm SHA256 C:\\path\\to\\suspect.exe"
        }
      ]
    },
    {
      "id": "eztools",
      "title": "EZTools",
      "order": 4,
      "icon": "fa-wrench",
      "defaultOpen": true,
      "commands": [
        {
          "id": "evtxecmd",
          "title": "EvtxECmd - Parse EVTX",
          "description": "Parse Windows event logs to CSV for Timeline Explorer review.",
          "command": "EvtxECmd.exe -d C:\\kape_out\\C\\Windows\\System32\\winevt\\Logs --csv C:\\parsed\\evtx\\"
        },
        {
          "id": "pecmd",
          "title": "PECmd - Parse Prefetch",
          "description": "Parse Prefetch files for program execution counts, timestamps, and loaded files.",
          "command": "PECmd.exe -d C:\\kape_out\\C\\Windows\\Prefetch --csv C:\\parsed\\prefetch\\"
        },
        {
          "id": "mftecmd",
          "title": "MFTECmd - Parse $MFT",
          "description": "Parse the Master File Table ($SI and $FN timestamps) for filesystem timeline.",
          "command": "MFTECmd.exe -f C:\\kape_out\\C\\$MFT --csv C:\\parsed\\mft\\"
        },
        {
          "id": "mftecmd-usn",
          "title": "MFTECmd - Parse $UsnJrnl ($J)",
          "description": "Parse the NTFS change journal paired with $MFT to resolve full file paths.",
          "command": "MFTECmd.exe -f C:\\kape_out\\C\\$Extend\\$J -m C:\\kape_out\\C\\$MFT --csv C:\\parsed\\usn\\"
        },
        {
          "id": "amcache",
          "title": "AmcacheParser - Parse Amcache.hve",
          "description": "Parse Amcache for program execution, SHA1 hashes, and unassociated entries (-i).",
          "command": "AmcacheParser.exe -f C:\\kape_out\\C\\Windows\\AppCompat\\Programs\\Amcache.hve -i --csv C:\\parsed\\amcache\\"
        },
        {
          "id": "appcompatcache",
          "title": "AppCompatCacheParser - Parse ShimCache",
          "description": "Parse ShimCache from the SYSTEM registry hive for binary presence/execution.",
          "command": "AppCompatCacheParser.exe -f C:\\kape_out\\C\\Windows\\System32\\config\\SYSTEM --csv C:\\parsed\\shimcache\\"
        },
        {
          "id": "recmd",
          "title": "RECmd - Batch Registry Triage",
          "description": "Run Kroll batch file across collected hives (Run keys, Services, USB, BAM, UserAssist).",
          "command": "RECmd.exe -d C:\\kape_out\\C --bn BatchExamples\\Kroll_Batch.reb --nl false --csv C:\\parsed\\registry\\"
        },
        {
          "id": "lecmd",
          "title": "LECmd - Parse LNK Shortcuts",
          "description": "Parse Windows shortcut files for target paths, timestamps, and volume serials.",
          "command": "LECmd.exe -d C:\\kape_out\\C\\Users --csv C:\\parsed\\lnk\\"
        },
        {
          "id": "jlecmd",
          "title": "JLECmd - Parse Jump Lists",
          "description": "Parse Automatic and Custom Destinations for recent file/app interaction.",
          "command": "JLECmd.exe -d C:\\kape_out\\C\\Users --csv C:\\parsed\\jumplists\\"
        },
        {
          "id": "sbecmd",
          "title": "SBECmd - Parse ShellBags",
          "description": "Parse UsrClass.dat and NTUSER.DAT for browsed folders (even deleted/removable).",
          "command": "SBECmd.exe -d C:\\kape_out\\C\\Users --csv C:\\parsed\\shellbags\\"
        },
        {
          "id": "rbcmd",
          "title": "RBCmd - Parse $Recycle.Bin",
          "description": "Recover original paths and deletion timestamps from $I metadata files.",
          "command": "RBCmd.exe -d C:\\kape_out\\C\\$Recycle.Bin --csv C:\\parsed\\recyclebin\\"
        },
        {
          "id": "srumecmd",
          "title": "SrumECmd - Parse SRUM Database",
          "description": "Extract app execution and network bytes sent/received per user from SRUDB.dat.",
          "command": "SrumECmd.exe -f C:\\kape_out\\C\\Windows\\System32\\sru\\SRUDB.dat -r C:\\kape_out\\C\\Windows\\System32\\config\\SOFTWARE --csv C:\\parsed\\srum\\"
        }
      ]
    },
    {
      "id": "evtx-triage",
      "title": "Chainsaw & Hayabusa",
      "order": 5,
      "icon": "fa-magnifying-glass-chart",
      "commands": [
        {
          "id": "chainsaw-hunt",
          "title": "Chainsaw - Sigma Hunt on EVTX",
          "description": "Run Sigma + built-in Chainsaw detection rules across collected EVTX logs.",
          "command": "chainsaw hunt C:\\kape_out\\C\\Windows\\System32\\winevt\\Logs\\ -s sigma/rules/ --mapping mappings/sigma-event-logs-all.yml -r rules/ --csv --output C:\\parsed\\chainsaw\\"
        },
        {
          "id": "chainsaw-search-eid",
          "title": "Chainsaw - Filter by Event ID",
          "description": "Fast search for a specific Event ID (e.g., 4624 logons or 7045 services).",
          "command": "chainsaw search -t 'Event.System.EventID: =7045' C:\\kape_out\\C\\Windows\\System32\\winevt\\Logs\\System.evtx"
        },
        {
          "id": "hayabusa-timeline",
          "title": "Hayabusa - Alert CSV Timeline",
          "description": "Generate a Sigma-enriched alert timeline from EVTX in seconds.",
          "command": "hayabusa csv-timeline -d C:\\kape_out\\C\\Windows\\System32\\winevt\\Logs\\ -o C:\\parsed\\hayabusa.csv -p standard"
        },
        {
          "id": "hayabusa-metrics",
          "title": "Hayabusa - Event ID Metrics",
          "description": "Summarize Event ID counts and time coverage across a folder of logs.",
          "command": "hayabusa eid-metrics -d C:\\kape_out\\C\\Windows\\System32\\winevt\\Logs\\"
        }
      ]
    },
    {
      "id": "plaso-tsk",
      "title": "Plaso & Sleuth Kit",
      "order": 6,
      "icon": "fa-clock-rotate-left",
      "commands": [
        {
          "id": "plaso-l2t",
          "title": "log2timeline - Build Super Timeline",
          "description": "Extract timestamps from disk image or triage folder into a Plaso storage file.",
          "command": "log2timeline.py --storage-file case.plaso /cases/evidence.E01"
        },
        {
          "id": "plaso-psort",
          "title": "psort - Time-Sliced CSV Export",
          "description": "Filter a Plaso file to a specific incident window and export as l2tcsv.",
          "command": "psort.py -o l2tcsv -w timeline.csv case.plaso \"date > '2026-01-01 00:00:00' AND date < '2026-01-15 23:59:59'\""
        },
        {
          "id": "tsk-mmls",
          "title": "mmls - List Partition Offsets",
          "description": "Find partition start sector offset before running fls or icat on a raw image.",
          "command": "mmls /cases/disk.raw"
        },
        {
          "id": "tsk-fls-mactime",
          "title": "fls + mactime - Filesystem Timeline",
          "description": "Generate a MACB bodyfile from a partition and convert it to a CSV timeline.",
          "command": "fls -r -m C:/ -o <offset> /cases/disk.raw > bodyfile.txt && mactime -b bodyfile.txt -d > fs_timeline.csv"
        },
        {
          "id": "tsk-icat",
          "title": "icat - Extract File by Inode",
          "description": "Carve a file (including deleted files) from an image by its MFT/inode number.",
          "command": "icat -o <offset> /cases/disk.raw <inode> > extracted.bin"
        }
      ]
    },
    {
      "id": "winpmem",
      "title": "Memory & VSS Acquisition",
      "order": 7,
      "icon": "fa-memory",
      "commands": [
        {
          "id": "winpmem-acquire",
          "title": "WinPmem - Acquire Raw RAM",
          "description": "Capture Windows physical memory to a raw image file.",
          "command": "winpmem.exe memory.raw"
        },
        {
          "id": "winpmem-write-protected",
          "title": "WinPmem Mini (x64)",
          "description": "Lightweight x64 memory capture using the signed write-protected driver.",
          "command": "winpmem_mini_x64.exe memory.raw"
        },
        {
          "id": "avml-linux",
          "title": "AVML - Linux Memory Acquisition",
          "description": "Acquire volatile Linux memory in LiME format without compiling a kernel module.",
          "command": "sudo ./avml --compress /mnt/usb/memory.lime"
        },
        {
          "id": "vss-list-mount",
          "title": "Volume Shadow Copies - List & Mount",
          "description": "List available shadow copies and mount one read-only to inspect prior file states.",
          "command": "vssadmin list shadows && mklink /d C:\\vss1 \\\\?\\GLOBALROOT\\Device\\HarddiskVolumeShadowCopy1\\"
        }
      ]
    },
    {
      "id": "volatility",
      "title": "Volatility 3",
      "order": 8,
      "icon": "fa-microchip",
      "defaultOpen": true,
      "commands": [
        {
          "id": "vol3-info",
          "title": "System Info",
          "description": "Identify OS build, kernel version, and architecture from the dump.",
          "command": "vol -f memory.raw windows.info"
        },
        {
          "id": "vol3-pslist",
          "title": "Process List (pslist)",
          "description": "Walk active EPROCESS list for running processes at capture time.",
          "command": "vol -f memory.raw windows.pslist"
        },
        {
          "id": "vol3-psscan",
          "title": "Process Scan (psscan)",
          "description": "Pool-tag scan to uncover terminated or unlinked (hidden) processes.",
          "command": "vol -f memory.raw windows.psscan"
        },
        {
          "id": "vol3-pstree",
          "title": "Process Tree (pstree)",
          "description": "Parent-child hierarchy for spotting rogue process chains.",
          "command": "vol -f memory.raw windows.pstree"
        },
        {
          "id": "vol3-cmdline",
          "title": "Process Command Lines",
          "description": "Recover process arguments and execution strings from PEB.",
          "command": "vol -f memory.raw windows.cmdline"
        },
        {
          "id": "vol3-netscan",
          "title": "Network Connections (netscan)",
          "description": "Active sockets, closed connections, and listening ports from memory.",
          "command": "vol -f memory.raw windows.netscan"
        },
        {
          "id": "vol3-malfind",
          "title": "Injected Code (malfind + dump)",
          "description": "Find RWX/private executable memory regions and dump injected payloads.",
          "command": "vol -f memory.raw -o ./dump windows.malfind --dump"
        },
        {
          "id": "vol3-dlllist",
          "title": "Loaded DLLs (dlllist)",
          "description": "List modules loaded into a specific PID to spot DLL sideloading or injection.",
          "command": "vol -f memory.raw windows.dlllist --pid <PID>"
        },
        {
          "id": "vol3-filescan-dump",
          "title": "Find & Dump Cached Files",
          "description": "Locate FILE_OBJECT addresses in RAM then carve the file by virtual address.",
          "command": "vol -f memory.raw windows.filescan | grep -i \"suspect\" && vol -f memory.raw -o ./dump windows.dumpfiles --virtaddr <ADDR>"
        },
        {
          "id": "vol3-svcscan",
          "title": "Windows Services (svcscan)",
          "description": "Enumerate services and binary paths in memory to spot service persistence.",
          "command": "vol -f memory.raw windows.svcscan"
        },
        {
          "id": "vol3-printkey",
          "title": "Registry Key Query (printkey)",
          "description": "Inspect persistence keys (e.g., Run) directly from in-memory registry hives.",
          "command": "vol -f memory.raw windows.registry.printkey --key \"Software\\Microsoft\\Windows\\CurrentVersion\\Run\""
        }
      ]
    },
    {
      "id": "memprocfs",
      "title": "MemProcFS",
      "order": 9,
      "icon": "fa-folder-tree",
      "commands": [
        {
          "id": "memprocfs-mount",
          "title": "Mount Memory Image (Forensic Mode)",
          "description": "Mount a memory dump as a virtual filesystem and run automated forensic scans.",
          "command": "memprocfs.exe -device memory.raw -forensic 1"
        },
        {
          "id": "memprocfs-mount-m",
          "title": "Mount to Drive Letter M:",
          "description": "Mount memory image to M: for Explorer, timeline, and tool access.",
          "command": "memprocfs.exe -mount m -device memory.raw -forensic 1"
        },
        {
          "id": "memprocfs-findevil",
          "title": "Inspect FindEvil & Auto-Timelines",
          "description": "Check MemProcFS automated injection/anomaly report and unified memory timeline.",
          "command": "type M:\\forensic\\findevil\\findevil.txt && dir M:\\forensic\\timeline\\"
        },
        {
          "id": "memprocfs-volatility",
          "title": "Run Volatility Plugin via MemProcFS",
          "description": "Execute a Volatility plugin through the MemProcFS Python API.",
          "command": "memprocfs.exe -device memory.raw -forensic 1 -pythonexec \"vol windows.pslist\""
        }
      ]
    },
    {
      "id": "dd",
      "title": "Disk Imaging (dd / EWF)",
      "order": 10,
      "icon": "fa-hard-drive",
      "commands": [
        {
          "id": "dd-acquire",
          "title": "dd - Create Raw Disk Image",
          "description": "Bit-for-bit copy of a source device to a raw image file.",
          "command": "sudo dd if=/dev/sdb of=/cases/disk.img bs=64k conv=noerror,sync status=progress"
        },
        {
          "id": "dd-hash",
          "title": "dd - Image + SHA256 Hash",
          "description": "Create raw image and compute SHA256 hash inline for chain of custody.",
          "command": "sudo dd if=/dev/sdb bs=64k conv=noerror,sync status=progress | tee /cases/disk.img | sha256sum | tee /cases/disk.img.sha256"
        },
        {
          "id": "dd-verify",
          "title": "Verify Image Hash",
          "description": "Confirm evidence integrity against the acquisition SHA256 hash.",
          "command": "sha256sum /cases/disk.img && cat /cases/disk.img.sha256"
        },
        {
          "id": "ewfacquire",
          "title": "ewfacquire - Compressed E01 Image",
          "description": "Acquire a compressed Expert Witness (E01) image with embedded SHA256 metadata.",
          "command": "sudo ewfacquire /dev/sdb -t /cases/evidence -c fast -f encase6 -d sha256"
        }
      ]
    },
    {
      "id": "linux-net",
      "title": "Linux, Browser & PCAP",
      "order": 11,
      "icon": "fa-network-wired",
      "commands": [
        {
          "id": "uac-triage",
          "title": "UAC - Linux IR Triage Collection",
          "description": "Collect Linux volatile state, logs, persistence, and artifacts using Unix-like Artifacts Collector.",
          "command": "sudo ./uac -p ir_triage /tmp/uac_out"
        },
        {
          "id": "hindsight-chrome",
          "title": "Hindsight - Parse Chrome / Edge Profile",
          "description": "Parse Chromium history, downloads, cache, and cookies into XLSX/SQLite.",
          "command": "hindsight.py -i \"C:\\kape_out\\C\\Users\\<user>\\AppData\\Local\\Google\\Chrome\\User Data\\Default\" -o C:\\parsed\\chrome"
        },
        {
          "id": "tshark-dns",
          "title": "tshark - Extract DNS Queries",
          "description": "List DNS requests with UTC timestamps and source IPs from a PCAP.",
          "command": "tshark -r capture.pcap -Y \"dns.flags.response == 0\" -T fields -e frame.time_utc -e ip.src -e dns.qry.name"
        },
        {
          "id": "tshark-sni-http",
          "title": "tshark - Extract TLS SNI & HTTP Hosts",
          "description": "Surface contacted domains across HTTPS (SNI) and cleartext HTTP traffic.",
          "command": "tshark -r capture.pcap -Y \"tls.handshake.extensions_server_name || http.host\" -T fields -e frame.time_utc -e ip.src -e ip.dst -e tls.handshake.extensions_server_name -e http.host"
        },
        {
          "id": "tshark-export-http",
          "title": "tshark - Export HTTP Objects",
          "description": "Carve downloaded payloads and web files directly from a PCAP.",
          "command": "tshark -r capture.pcap --export-objects http,./exported_http"
        }
      ]
    }
  ],
  "kql": [
    {
      "id": "device",
      "title": "Device",
      "icon": "fa-desktop",
      "defaultOpen": true,
      "commands": [
        {
          "id": "device-process-placeholder",
          "title": "Process creation - template",
          "description": "Placeholder. Replace filters with your hunt criteria.",
          "command": "DeviceProcessEvents\n| where Timestamp > ago(7d)\n| where ActionType == \"ProcessCreated\"\n| project Timestamp, DeviceName, InitiatingProcessFileName, FileName, ProcessCommandLine\n| take 100"
        },
        {
          "id": "device-network-placeholder",
          "title": "Outbound connection - template",
          "description": "Placeholder. Filter by remote IP, port, or process.",
          "command": "DeviceNetworkEvents\n| where Timestamp > ago(7d)\n| where RemotePort == 443\n| project Timestamp, DeviceName, InitiatingProcessFileName, RemoteIP, RemotePort\n| take 100"
        }
      ]
    },
    {
      "id": "identity",
      "title": "Identity & Auth",
      "icon": "fa-user-shield",
      "commands": [
        {
          "id": "signin-failures-placeholder",
          "title": "Failed sign-ins - template",
          "description": "Placeholder. Add account, IP, or app filters as needed.",
          "command": "SigninLogs\n| where TimeGenerated > ago(24h)\n| where ResultType != 0\n| summarize FailedAttempts = count() by UserPrincipalName, IPAddress\n| order by FailedAttempts desc"
        },
        {
          "id": "risky-signin-placeholder",
          "title": "Risky sign-ins - template",
          "description": "Placeholder. Requires Entra ID P2 / Identity Protection.",
          "command": "AADIdentityProtectionSignInLogs\n| where TimeGenerated > ago(7d)\n| where RiskLevelDuringSignIn in (\"medium\", \"high\")\n| project TimeGenerated, UserPrincipalName, IPAddress, RiskLevelDuringSignIn, RiskDetail"
        }
      ]
    },
    {
      "id": "email",
      "title": "Email & Phishing",
      "icon": "fa-envelope",
      "commands": [
        {
          "id": "email-threat-placeholder",
          "title": "Malicious email - template",
          "description": "Placeholder. Defender for Office 365 / MDO required.",
          "command": "EmailEvents\n| where Timestamp > ago(7d)\n| where ThreatTypes has \"Phish\"\n| project Timestamp, SenderFromAddress, RecipientEmailAddress, Subject, DeliveryAction"
        }
      ]
    },
    {
      "id": "hunting",
      "title": "Threat Hunting",
      "icon": "fa-crosshairs",
      "commands": [
        {
          "id": "powershell-encoded-placeholder",
          "title": "Encoded PowerShell - template",
          "description": "Placeholder. Hunt for common LOLBin abuse patterns.",
          "command": "DeviceProcessEvents\n| where Timestamp > ago(7d)\n| where FileName =~ \"powershell.exe\"\n| where ProcessCommandLine has_any (\"-enc\", \"-EncodedCommand\", \"FromBase64String\")\n| project Timestamp, DeviceName, AccountName, ProcessCommandLine"
        },
        {
          "id": "lolbin-schtasks-placeholder",
          "title": "Schtasks creation - template",
          "description": "Placeholder. Scheduled task creation via command line.",
          "command": "DeviceProcessEvents\n| where Timestamp > ago(7d)\n| where FileName =~ \"schtasks.exe\"\n| where ProcessCommandLine has \"Create\"\n| project Timestamp, DeviceName, AccountName, ProcessCommandLine"
        }
      ]
    }
  ],
  "cheatsheets": [
    {
      "id": "ir-process",
      "title": "DFIR Process (PICERL)",
      "order": 1,
      "icon": "fa-list-check",
      "defaultOpen": true,
      "summary": "Core incident response workflow. Confirm scope and preserve volatile evidence before wiping or rebooting.",
      "columns": [
        "Phase",
        "Goal",
        "Key Actions & Outputs"
      ],
      "rows": [
        [
          "1. Preparation",
          "Ready tooling & visibility",
          "Keep KAPE/Velociraptor/WinPmem staged, confirm log retention (4688, 4104, Sysmon), verify jump-box & write-blockers."
        ],
        [
          "2. Identification",
          "Confirm & scope the incident",
          "Validate alert, identify patient zero, pivot on IOCs (hashes, IPs, accounts, hosts) to map full blast radius."
        ],
        [
          "3. Containment",
          "Stop bleed without tipping off",
          "Short-term: isolate host (EDR/VLAN), disable compromised accounts/tokens. Long-term: block C2, patch entry point."
        ],
        [
          "4. Acquisition",
          "Preserve defensible evidence",
          "Follow RFC 3227 volatility order: RAM -> live network/procs -> KAPE triage / disk image. SHA256 hash + chain of custody."
        ],
        [
          "5. Analysis",
          "Build the timeline & root cause",
          "Parse EVTX (Hayabusa/Chainsaw/EvtxECmd) + EZTools + memory. Pivot around patient zero timestamp to reconstruct initial access -> persistence -> lateral movement -> impact."
        ],
        [
          "6. Eradication & Recovery",
          "Remove foothold & validate clean",
          "Remove persistence (tasks, services, Run keys, WMI, web shells), reset creds/KRBTGT if AD hit, rebuild if rootkit/unknown scope, monitor closely."
        ],
        [
          "7. Lessons Learned",
          "Close gaps & write detections",
          "Document timeline, root cause, detection rules (Sigma/KQL), and hardening fixes while details are fresh."
        ]
      ]
    },
    {
      "id": "ir-best-practices",
      "title": "IR Best Practices & Golden Rules",
      "order": 2,
      "icon": "fa-circle-check",
      "defaultOpen": true,
      "summary": "Operational habits that prevent tipping off attackers, destroying volatile evidence, or losing track of scope during live IR.",
      "columns": [
        "Area",
        "Best Practice",
        "Why It Matters"
      ],
      "rows": [
        [
          "Scoping",
          "Scope before containing",
          "Whack-a-mole isolation or single password resets tip off attackers and can trigger early ransomware or cleanup."
        ],
        [
          "Comms & OPSEC",
          "Out-of-band comms; hash-lookup only on VT",
          "Never discuss IR on compromised Teams/email or upload sensitive internal files/binaries to public sandboxes."
        ],
        [
          "Volatile Evidence",
          "Isolate \u2014 never reboot or power off",
          "Rebooting destroys RAM, sockets, unlinked processes, and BitLocker keys. Use EDR containment or VLAN isolation."
        ],
        [
          "Identity Hygiene",
          "Disable (never delete) + revoke sessions",
          "Deleting accounts breaks SID attribution. Resetting passwords alone leaves active refresh tokens, MFA, OAuth apps, and inbox rules alive."
        ],
        [
          "Time & Logging",
          "UTC everything + running action log",
          "Normalize every note and tool export to UTC. Log timestamp, host, exact command, and result for handoffs and legal review."
        ],
        [
          "Evidence Handling",
          "Hash on acquisition, analyze copies",
          "SHA-256 on capture and before analysis. Triage fast (KAPE --vhdx / Velociraptor + RAM); full-image selectively."
        ],
        [
          "Analysis",
          "Anchor pivot time + corroborate artifacts",
          "Inspect +/-30-60 min around a confirmed pivot event. Cross-check $SI vs $FN/$J, Prefetch vs Amcache/BAM, and host vs off-box logs."
        ],
        [
          "Reporting",
          "Label Confirmed / Inferred / Open",
          "Keep exec summary (impact, scope, status) separate from technical timeline/IOCs. Stick to observable facts \u2014 no speculation."
        ]
      ]
    },
    {
      "id": "windows-event-ids",
      "title": "High-Value Windows Event IDs",
      "order": 3,
      "icon": "fa-scroll",
      "defaultOpen": true,
      "summary": "Most common event IDs across Windows IR engagements. Start here when triaging EVTX with EvtxECmd, Chainsaw, or Hayabusa.",
      "columns": [
        "Event ID",
        "Log",
        "Meaning",
        "IR Value"
      ],
      "rows": [
        [
          "4624 / 4625",
          "Security",
          "Successful / Failed logon",
          "Track lateral movement, brute force, and Logon Type (especially 3, 9, 10)."
        ],
        [
          "4648",
          "Security",
          "Logon using explicit credentials",
          "RunAs / PsExec / lateral pivoting from a host using alternate creds."
        ],
        [
          "4672",
          "Security",
          "Special privileges assigned to logon",
          "Confirms admin/SYSTEM-level session established (pair with 4624 Logon ID)."
        ],
        [
          "4688",
          "Security",
          "New process created",
          "Parent process, target process, and command line (requires GPO command-line auditing)."
        ],
        [
          "4697 / 7045",
          "Security / System",
          "New service installed",
          "Classic persistence & PsExec/SMBExec lateral movement; inspect ImagePath."
        ],
        [
          "4698 / 106",
          "Security / TaskScheduler",
          "Scheduled task created / registered",
          "Inspect XML action, trigger, and author for persistence."
        ],
        [
          "4720 / 4732",
          "Security",
          "User created / added to local group",
          "Backdoor local admin accounts (Administrators, Remote Desktop Users)."
        ],
        [
          "4768 / 4769 / 4776",
          "Security (DC)",
          "Kerberos TGT / TGS / NTLM auth",
          "Kerberoasting (RC4 0x17), Golden/Silver tickets, Pass-the-Hash."
        ],
        [
          "1102 / 104",
          "Security / System",
          "Audit / Event log cleared",
          "Anti-forensics red flag \u2014 check SubjectUserName and surrounding timestamps."
        ],
        [
          "4103 / 4104",
          "PowerShell Operational",
          "Module / Script Block logging",
          "Captures deobfuscated PowerShell payloads even when -EncodedCommand is used."
        ],
        [
          "1149",
          "TerminalServices-RCM",
          "RDP auth succeeded (network layer)",
          "Logs source IP and username before full Windows logon (correlate with 4624 Type 10)."
        ],
        [
          "21 / 24 / 25",
          "TerminalServices-LSM",
          "RDP logon / disconnect / reconnect",
          "Tracks interactive RDP session lifecycle and source IP."
        ],
        [
          "1116 / 1117 / 5001",
          "Windows Defender",
          "Malware detected / action / RTP disabled",
          "Early warning of dropped payloads or attacker tampering with AV."
        ],
        [
          "1 / 3 / 7",
          "Sysmon",
          "Process create / Network / Image load",
          "Full command line + hashes, outbound C2 connections, DLL sideloading."
        ],
        [
          "8 / 10",
          "Sysmon",
          "CreateRemoteThread / ProcessAccess",
          "Process injection and LSASS credential dumping (TargetImage = lsass.exe)."
        ],
        [
          "11 / 12-14 / 15 / 22",
          "Sysmon",
          "File create / Registry / ADS / DNS",
          "Payload drops, persistence edits, Mark-of-the-Web streams, C2 DNS lookups."
        ]
      ]
    },
    {
      "id": "logon-types",
      "title": "Windows Logon Types (4624 / 4625)",
      "order": 4,
      "icon": "fa-right-to-bracket",
      "defaultOpen": true,
      "summary": "Always check the LogonType field on 4624/4625 events \u2014 it separates physical console use from SMB, RDP, and credential abuse.",
      "columns": [
        "Type",
        "Name",
        "What It Means",
        "IR Red Flags"
      ],
      "rows": [
        [
          "2",
          "Interactive",
          "Local keyboard/console logon (or Hyper-V/VMware console)",
          "Unexpected interactive logon on a server or service account."
        ],
        [
          "3",
          "Network",
          "SMB, WMI, WinRM, PsExec, network share access",
          "Most common lateral movement type; inspect Source Network Address and Auth Package (NTLM vs Kerberos)."
        ],
        [
          "4",
          "Batch",
          "Scheduled task execution",
          "Attacker persistence running under compromised user or service creds."
        ],
        [
          "5",
          "Service",
          "Windows service startup",
          "Check if paired with newly installed service (7045) or weird account."
        ],
        [
          "7",
          "Unlock",
          "Workstation screen unlock (also RDP reconnect)",
          "Confirms physical/interactive presence; note RDP reconnects also log Type 7."
        ],
        [
          "8",
          "NetworkCleartext",
          "Cleartext credentials over network (IIS Basic, WinRM Basic)",
          "Rare in modern AD \u2014 flag immediately if seen unexpectedly."
        ],
        [
          "9",
          "NewCredentials",
          "RunAs /netonly \u2014 local token unchanged, new creds for network",
          "Strong indicator of Pass-the-Hash, Overpass-the-Hash, or Cobalt Strike make_token."
        ],
        [
          "10",
          "RemoteInteractive",
          "RDP / Terminal Services logon",
          "Correlate with TerminalServices-RCM 1149 and LSM 21/25 for source IP."
        ],
        [
          "11",
          "CachedInteractive",
          "Offline logon using cached domain credentials",
          "Laptop off-network; unusual on always-connected servers."
        ]
      ]
    },
    {
      "id": "windows-processes",
      "title": "Core Windows Processes (Know Normal)",
      "order": 5,
      "icon": "fa-microchip",
      "defaultOpen": false,
      "summary": "SANS FOR508 / GCFA baseline for spotting masquerading, rogue parents, or injected processes in Volatility, EDR, and live triage.",
      "columns": [
        "Process",
        "Expected Path",
        "Normal Parent",
        "Normal Account & Count",
        "Red Flags"
      ],
      "rows": [
        [
          "System (PID 4)",
          "N/A (kernel)",
          "None",
          "Local System \u00b7 1 instance",
          "Non-PID 4, or has a disk path."
        ],
        [
          "smss.exe",
          "%SystemRoot%\\System32\\",
          "System (PID 4)",
          "Local System \u00b7 1 persistent",
          "Wrong path, multiple persistent copies, non-System parent."
        ],
        [
          "csrss.exe",
          "%SystemRoot%\\System32\\",
          "smss.exe (exits, so parent missing)",
          "Local System \u00b7 2+ (Session 0 + user sessions)",
          "Running outside System32, spelling spoof (csrsss.exe)."
        ],
        [
          "wininit.exe",
          "%SystemRoot%\\System32\\",
          "smss.exe (exits)",
          "Local System \u00b7 1 (Session 0)",
          "Multiple instances or running in Session 1+."
        ],
        [
          "services.exe",
          "%SystemRoot%\\System32\\",
          "wininit.exe",
          "Local System \u00b7 1 (Session 0)",
          "Wrong parent, multiple instances, spawned from non-System32."
        ],
        [
          "lsass.exe",
          "%SystemRoot%\\System32\\",
          "wininit.exe",
          "Local System \u00b7 1 (Session 0)",
          "More than 1 instance, wrong path, or child processes spawned by lsass."
        ],
        [
          "svchost.exe",
          "%SystemRoot%\\System32\\",
          "services.exe",
          "SYSTEM / LocalService / NetworkService \u00b7 Many",
          "Parent != services.exe, missing -k <group> flag, running as normal user, wrong path."
        ],
        [
          "winlogon.exe",
          "%SystemRoot%\\System32\\",
          "smss.exe (exits)",
          "Local System \u00b7 1 per user session",
          "Wrong path or unexpected parent."
        ],
        [
          "explorer.exe",
          "%SystemRoot%\\",
          "userinit.exe (exits)",
          "Logged-on user \u00b7 1 per user session",
          "Running from System32/Temp/AppData, or spawning PowerShell/cmd suspiciously."
        ],
        [
          "RuntimeBroker.exe",
          "%SystemRoot%\\System32\\",
          "svchost.exe (-k DcomLaunch)",
          "Logged-on user \u00b7 1+",
          "Parent != svchost.exe, wrong path, or missing -Embedding argument."
        ],
        [
          "taskhostw.exe",
          "%SystemRoot%\\System32\\",
          "svchost.exe (-k netsvcs)",
          "Logged-on user / LocalService \u00b7 1+",
          "Wrong path or non-svchost parent."
        ]
      ]
    },
    {
      "id": "lateral-movement",
      "title": "Lateral Movement Artifact Matrix",
      "order": 6,
      "icon": "fa-arrows-left-right",
      "defaultOpen": false,
      "summary": "Map how attackers pivot host-to-host by correlating artifacts on BOTH the source pivot box and target victim box.",
      "columns": [
        "Method",
        "Source Host Artifacts",
        "Target Host Artifacts",
        "Key Event IDs"
      ],
      "rows": [
        [
          "RDP",
          "Terminal Server Client\\Servers MRU, Default.rdp, RDP Bitmap Cache (bcache*.bmc), Credential Manager",
          "4624 Type 10, TerminalServices-RCM 1149, LSM 21/24/25, User profile created, ShellBags/UserAssist",
          "Src: RDPClient 1024/1102 \u00b7 Dst: 4624 (T10), 1149, 21/25"
        ],
        [
          "SMB / PsExec",
          "Prefetch/Amcache/ShimCache for psexec.exe, NTUSER Mounted/Share history, Sysmon 3 (port 445)",
          "PSEXESVC.exe in C:\\Windows\\, Service installed (7045), Named pipe activity, 4624 Type 3, 5140/5145 (ADMIN$/IPC$)",
          "Dst: 4624 (T3), 5140, 5145, 7045, 4697"
        ],
        [
          "WMI (wmic / Impacket)",
          "Process cmdline (wmic /node:), Sysmon 3 (port 135 + high RPC ports)",
          "WmiPrvSE.exe spawning cmd/powershell/rundll32, 4624 Type 3, WMI-Activity Operational log",
          "Dst: 4624 (T3), 4688 (parent WmiPrvSE.exe), WMI 5857-5861"
        ],
        [
          "WinRM / PSRemoting",
          "PowerShell Operational 4104, WinRM Operational log, Sysmon 3 (5985/5986)",
          "wsmprovhost.exe spawning PowerShell/child procs, 4624 Type 3, WinRM Operational 91/169, PowerShell 400/4104",
          "Dst: 4624 (T3), WinRM 91, PS 4104 (host = ServerRemoteHost)"
        ],
        [
          "Remote Scheduled Task",
          "schtasks /s <host> /create, at.exe, Sysmon 3 (445/135)",
          "XML in C:\\Windows\\System32\\Tasks\\, Registry TaskCache, svchost (-k netsvcs) launching task payload",
          "Dst: 4624 (T3), 4698, TaskScheduler 106/200/201"
        ],
        [
          "DCOM",
          "PowerShell/script instantiating MMC20/ShellWindows/Excel COM objects, Sysmon 3 (135 + ephemeral)",
          "mmc.exe / explorer.exe / excel.exe with -Embedding spawning unexpected child process, 4624 Type 3",
          "Dst: 4624 (T3), 4688 (unusual parent with -Embedding)"
        ]
      ]
    },
    {
      "id": "ntfs-timestamps",
      "title": "NTFS Timestamps (MACB & Timestomping)",
      "order": 7,
      "icon": "fa-clock",
      "defaultOpen": false,
      "summary": "File movement changes $STANDARD_INFORMATION ($SI) and $FILE_NAME ($FN) differently. Compare both in MFTECmd output to catch timestomping.",
      "columns": [
        "File Operation",
        "$SI (Modified / Accessed / Changed / Born)",
        "$FN (Born / Modified)",
        "Forensic Takeaway"
      ],
      "rows": [
        [
          "New File Created",
          "M, A, C, B all set to creation time",
          "All set to creation time",
          "Baseline: $SI and $FN match closely."
        ],
        [
          "File Copied (same or diff volume)",
          "M preserved from source; A, C, B set to copy time",
          "All set to copy time",
          "Classic tell: Modified (M) is OLDER than Born (B) \u2014 normal for copied/downloaded files."
        ],
        [
          "File Moved (same volume)",
          "M, A, B preserved; C (entry modified) updated",
          "Usually unchanged (updated on rename/move)",
          "Original creation time survives local moves."
        ],
        [
          "File Moved (different volume)",
          "Acts like Copy + Delete: M preserved; A, C, B = move time",
          "Set to move time on destination",
          "Cross-volume move resets Born (B) on destination."
        ],
        [
          "Timestomping (Win32 API)",
          "$SI M/A/B backdated to mimic system file; often .0000000 zeroed subseconds",
          "$FN stays at true kernel creation time (cannot be set from user-space)",
          "RED FLAG: $SI Born < $FN Born, or zeroed nanoseconds on $SI. Cross-check $UsnJrnl, Prefetch, and EVTX."
        ]
      ]
    },
    {
      "id": "volatility-triage",
      "title": "Evidence Triage & Order of Volatility",
      "order": 8,
      "icon": "fa-shield-halved",
      "defaultOpen": false,
      "summary": "RFC 3227 acquisition order plus quick decision rules for live triage vs full dead-box imaging.",
      "columns": [
        "Priority / Topic",
        "What To Capture",
        "Why / Practical Rule"
      ],
      "rows": [
        [
          "1. RAM (Most Volatile)",
          "WinPmem / AVML memory dump",
          "Captures injected shellcode, decrypted C2 configs, unlinked procs, network sockets, and cleartext keys lost on reboot."
        ],
        [
          "2. Live Network & System State",
          "tcpvcon, netstat, pslist/cmdline, logged-on sessions, ARP/DNS cache",
          "Volatile state shifts every second \u2014 grab before isolating if safe, or via EDR/Velociraptor."
        ],
        [
          "3. Fast Disk Triage",
          "KAPE !SANS_Triage (--vhdx) or Velociraptor KapeFiles",
          "90% of IR answers live in EVTX, $MFT, $J, Registry, Prefetch, Amcache, LNK, SRUM \u2014 minutes instead of hours."
        ],
        [
          "4. Full Disk Image",
          "dd / ewfacquire / FTK Imager (with write-blocker)",
          "Required for legal/HR/insider cases, deleted file carving, or unallocated space recovery."
        ],
        [
          "5. Off-Box Telemetry",
          "SIEM, EDR, firewall, DNS/proxy, Entra ID / M365 Unified Audit Log",
          "Harder for an attacker to tamper with; critical when local EVTX was cleared (1102/104)."
        ],
        [
          "Integrity & Notes",
          "SHA256 hash immediately + contemporaneous log",
          "Hash before & after transfer. Record exact UTC timestamps, hostnames, and every command run."
        ]
      ]
    }
  ]
};
