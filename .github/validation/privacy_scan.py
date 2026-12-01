import pathlib,re,sys
# Check tracked deployment text; report locations only, never matched secrets.
patterns={
 "private_key":r"-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----",
 "github_token":r"\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{40,})\b",
 "korean_resident_number_candidate":r"(?<!\d)\d{6}-[1-8]\d{6}(?!\d)",
 "aws_access_key":r"\bAKIA[A-Z0-9]{16}\b"
}
patterns.update({
 "mobile_candidate":r"(?<!\d)01[016789][- ]\d{3,4}[- ]\d{4}(?!\d)",
 "email_candidate":r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b",
 "account_candidate":r"(?:계좌번호|account_number)\s*[:=]\s*['\"]?\d[\d-]{8,19}",
 "slack_token":r"\bxox[baprs]-[A-Za-z0-9-]{10,}"
})
hits=0
for p in pathlib.Path('.').rglob('*'):
 if not p.is_file() or any(x in p.parts for x in ('.git','.github','node_modules')) or p.suffix.lower() not in ('.html','.js','.json','.webmanifest','.css','.txt'):
  continue
 for i,line in enumerate(p.read_text(errors='replace').splitlines(),1):
  for name,pattern in patterns.items():
   if re.search(pattern,line):
    print(f'{p}:{i}: {name}')
    hits+=1
print(f'Candidate findings: {hits}')
sys.exit(bool(hits))
