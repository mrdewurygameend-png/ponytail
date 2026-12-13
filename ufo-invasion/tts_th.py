"""Thai TTS: runs the library's tts_zh.py with the session's proxy CA bundle trusted (edge-tts pins certifi's bundle, which the agent proxy's re-signed TLS fails)."""
import os, ssl, sys, runpy
import edge_tts.communicate as c
c.SSL_CTX = ssl.create_default_context(cafile=os.environ.get('CCR_CA', '/root/.ccr/ca-bundle.crt'))
LIB = os.environ['LIB']
sys.argv = ['tts_zh.py'] + sys.argv[1:]
runpy.run_path(os.path.join(LIB, 'core/tts/tts_zh.py'), run_name='__main__')
