# Runs $LIB/core/tts/tts_zh.py, also trusting the extra CA bundle in $EXTRA_CA (edge-tts pins certifi; a TLS proxy needs its own CA).
import os, sys, runpy, edge_tts.network as n
if os.environ.get('EXTRA_CA'): n.SSL_CTX.load_verify_locations(os.environ['EXTRA_CA'])
sys.argv = sys.argv[1:]
runpy.run_path(sys.argv[0], run_name='__main__')
