# show.py <log.json> [n]: a play as text.
import json,sys
from datetime import datetime,timezone
n=int(sys.argv[2]) if len(sys.argv)>2 else 400
for e in json.load(open(sys.argv[1])):
    print(datetime.fromtimestamp(e['at']/1000,timezone.utc).strftime('%m-%d %H:%M'),e['kind'].upper(),(e.get('from','')+' → '+e.get('to','')) if e.get('from') else e.get('to',''),'|',e['text'][:n].replace('\n',' / '))
