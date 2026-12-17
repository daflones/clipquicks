"""Ledger anti-recobrança: toda chamada paga grava <nome>.pedido.json antes.
Se o pedido divergir do salvo ou o estado ficar ambíguo, recusa repetir.
"""
from pathlib import Path
import hashlib, json
from .util import get, put


def digest(payload):
    return hashlib.sha256(json.dumps(payload, ensure_ascii=False, sort_keys=True).encode('utf-8')).hexdigest()


class LedgerError(RuntimeError):
    pass


def marker_path(workdir, name):
    d = Path(workdir) / 'originais'
    d.mkdir(exist_ok=True, parents=True)
    return d / f'{name}.pedido.json'


def prepare(workdir, name, payload, filename):
    """Registra o pedido se for novo; devolve o marcador.
    Levanta LedgerError quando uma repetição exigiria nova cobrança ambígua."""
    mark = marker_path(workdir, name)
    req = {'digest': digest(payload), 'payload': payload, 'filename': filename}
    if mark.exists():
        saved = get(mark)
        if saved.get('digest') == req['digest']:
            return saved  # mesmo pedido — retomada segura, sem nova cobrança
        raise LedgerError(
            f'Pedido "{name}" diverge do registrado (digest diferente). '
            'Conferir originais antes de gerar nova cobrança.'
        )
    req.update(status='pendente', at=None)
    put(mark, req)
    return req


def commit(workdir, name, marker, extra=None):
    mark = marker_path(workdir, name)
    record = {k: marker.get(k) for k in ('digest', 'payload', 'filename')}
    record['status'] = 'salvo'
    if extra:
        record.update(extra)
    put(mark, record)
    return record


def pending_request(workdir, name):
    return get(marker_path(workdir, name))
