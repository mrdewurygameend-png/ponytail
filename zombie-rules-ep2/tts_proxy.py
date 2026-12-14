# Run core/tts/tts_zh.py with the sandbox proxy's CA (certifi's bundle lacks it); verification stays on.
import certifi, runpy, sys, os
certifi.where = lambda: "/root/.ccr/ca-bundle.crt"
sys.argv[0] = os.path.join(os.environ["LIB"], "core/tts/tts_zh.py")
runpy.run_path(sys.argv[0], run_name="__main__")
