import urllib.request
import urllib.error
import socket
import json
import logging
import os
from typing import Optional

class OllamaClient:
    def __init__(self, host: str = "http://localhost:11434", model: str = "qwen3:8b", timeout: Optional[float] = None):
        self.host = host
        self.model = model
        if timeout is None:
            env_timeout = os.environ.get("VETO_OLLAMA_TIMEOUT", "30")
            try:
                self.timeout = float(env_timeout)
            except ValueError:
                self.timeout = 30.0
        else:
            self.timeout = float(timeout)

    def chat(self, messages: list[dict], temperature: float = 0.0, timeout: Optional[float] = None) -> str:
        """
        Sends a chat request to Ollama and returns the message content.
        Uses temperature 0 for determinism and enforces an HTTP timeout.
        """
        effective_timeout = self.timeout if timeout is None else float(timeout)
        url = f"{self.host}/api/chat"
        data = {
            "model": self.model,
            "messages": messages,
            "stream": False,
            "options": {
                "temperature": temperature
            }
        }
        
        req = urllib.request.Request(
            url, 
            data=json.dumps(data).encode('utf-8'),
            headers={'Content-Type': 'application/json'}
        )
        
        try:
            with urllib.request.urlopen(req, timeout=effective_timeout) as response:
                result = json.loads(response.read().decode('utf-8'))
                return result.get('message', {}).get('content', '')
        except (TimeoutError, socket.timeout) as e:
            logging.error(f"Ollama request timed out after {effective_timeout}s: {e}")
            raise TimeoutError(f"Ollama request timed out after {effective_timeout}s") from e
        except urllib.error.URLError as e:
            if isinstance(e.reason, (TimeoutError, socket.timeout)):
                logging.error(f"Ollama request timed out after {effective_timeout}s: {e}")
                raise TimeoutError(f"Ollama request timed out after {effective_timeout}s") from e
            logging.error(f"Failed to connect to Ollama: {e}")
            raise Exception(f"Ollama connection error: {e}")
        except Exception as e:
            logging.error(f"Error communicating with Ollama: {e}")
            raise Exception(f"Ollama error: {e}")

    def check_health(self) -> bool:
        """
        Checks if Ollama is accessible.
        """
        try:
            with urllib.request.urlopen(self.host, timeout=min(self.timeout, 5.0)) as response:
                return response.status == 200
        except:
            return False
