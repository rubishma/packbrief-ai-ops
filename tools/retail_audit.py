"""Rebuild the published summaries from Chen (2015), UCI Online Retail, CC BY 4.0.
Usage: python tools/retail_audit.py path/to/online+retail.zip [output.js]
The workbook stays local. No customer data or individual invoices are exported.
"""
import sys, hashlib, json, zipfile
from collections import Counter, defaultdict
from pathlib import Path
from decimal import Decimal as D
from io import BytesIO
from openpyxl import load_workbook

source=Path(sys.argv[1])
checksum=hashlib.sha256(source.read_bytes()).hexdigest()
assert checksum=='f5385cbb54bbebf7196389109c6b0621faab0c304e3702548165e71c84aede8b', 'Check the original UCI archive'
with zipfile.ZipFile(source) as z:
    book=load_workbook(BytesIO(z.read('Online Retail.xlsx')),read_only=True,data_only=True)
rows=book.active.iter_rows(values_only=True)
assert list(next(rows))[:8]==['InvoiceNo','StockCode','Description','Quantity','InvoiceDate','UnitPrice','CustomerID','Country']
def blank():
    return dict(lines=0,positive=0,cancel=0,other=0,qty=0,orders=set(),voids=set(),gross=D(0),credited=D(0))
def record(g):
    g['lines']+=1
    if canceled:
        g['cancel']+=1
        g['voids'].add(inv)
        if q<0 and price>0:
            g['credited']-=q*price
    elif q>0 and price>0:
        g['positive']+=1
        g['orders'].add(inv)
        g['qty']+=q
        g['gross']+=q*price
    else:
        g['other']+=1
def clean(g):
    assert g['lines']==g['positive']+g['cancel']+g['other']
    return {k:len(v) if isinstance(v,set) else str(v.quantize(D('.01'))) if isinstance(v,D) else v for k,v in g.items()}

total=blank()
markets=defaultdict(blank)
periods=defaultdict(blank)
invoiceRows=Counter()
bounds=[]
for i,(invoice,sku,_,q,stamp,unit,_,country) in enumerate(rows,2):
    inv=str(invoice).strip().upper()
    canceled=inv.startswith('C')
    price=D(str(unit))
    month=stamp.strftime('%Y-%m')
    bounds.append(stamp.date())
    record(total)
    record(markets[country])
    record(periods[country,month])
    if not canceled and q>0 and price>0:
        invoiceRows[inv]+=1
book.close()
assert total['lines']==541909
assert sum(invoiceRows.values())==total['positive'] and len(invoiceRows)==len(total['orders'])
assert sum(x['gross'] for x in markets.values())==total['gross']
assert sum(x['cancel'] for x in markets.values())==total['cancel']
assert sum(x['positive'] for x in periods.values())==total['positive']
regions=sorted((k for k in markets if k not in ('United Kingdom','Unspecified','European Community')),key=lambda k:-markets[k]['gross'])
# Keep source country labels (including EIRE); ignore aggregates/unspecified when ranking.
regions=regions[:6]
result=dict(source='Chen, D. (2015). Online Retail. UCI Machine Learning Repository. CC BY 4.0.',
            doi='https://doi.org/10.24432/C5BW33',checksum=checksum,start=str(min(bounds)),end=str(max(bounds)),
            all=clean(total),multi=sum(v>1 for v in invoiceRows.values()),
            markets=[dict(country=k,total=clean(markets[k]),oct=clean(periods[k,'2011-10']),nov=clean(periods[k,'2011-11'])) for k in regions])
out=Path(sys.argv[2]) if len(sys.argv)>2 else Path(__file__).resolve().parents[1]/'docs/data/retail.js'
out.write_bytes(('// Derived aggregates only. Rebuild with tools/retail_audit.py\nconst RetailAudit='+json.dumps(result,indent=2)+';\n').encode())
print(result['all'],result['multi'])
print([(m['country'],m['total']['orders'],m['oct']['gross'],m['nov']['gross']) for m in result['markets']])