# Runs the library's tts_zh.py with the sandbox proxy's CA trusted (edge-tts pins certifi's bundle).
import os, ssl, sys, runpy
import edge_tts.network as n, edge_tts.communicate as c
ctx = ssl.create_default_context(cafile=os.environ.get('SSL_CERT_FILE') or None)
n.SSL_CTX = c.SSL_CTX = ctx
sys.argv = sys.argv[1:]
runpy.run_path(sys.argv[0], run_name='__main__')
