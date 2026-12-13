# runs core/tts/tts_zh.py with the sandbox proxy CA added to edge-tts's trust store
import sys, runpy, edge_tts.network as n
n.SSL_CTX.load_verify_locations('/root/.ccr/ca-bundle.crt')
sys.argv = ['tts_zh.py'] + sys.argv[1:]
runpy.run_path('core/tts/tts_zh.py', run_name='__main__')
