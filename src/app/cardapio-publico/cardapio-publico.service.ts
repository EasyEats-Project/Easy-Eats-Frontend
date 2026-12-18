import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import type { FormaPagamento } from '../vendas/venda.service';

export type TipoEntrega = 'DELIVERY' | 'RETIRADA';

export interface ProdutoCardapio {
  id: number;
  nome: string;
  descricao: string | null;
  preco: number;
}

export interface CategoriaCardapio {
  id: number;
  nome: string;
  produtos: ProdutoCardapio[];
}

/** Espelha o CardapioPublicoDto do backend. */
export interface CardapioPublico {
  nomeEstabelecimento: string;
  aceitaDelivery: boolean;
  aceitaRetirada: boolean;
  formasPagamento: FormaPagamento[];
  categorias: CategoriaCardapio[];
}

export interface EnderecoEntrega {
  cep: string;
  rua: string;
  numero: string;
  complemento: string;
  bairro: string;
  cidade: string;
  referencia: string;
}

/** Espelha o PedidoCardapioDto do backend. */
export interface PedidoCardapioPayload {
  nome: string;
  telefone: string;
  tipoEntrega: TipoEntrega;
  endereco: EnderecoEntrega | null;
  formaPagamento: FormaPagamento;
  trocoPara: number | null;
  observacao: string | null;
  itens: { produtoId: number; quantidade: number }[];
}

export interface PedidoCardapioCriado {
  numeroPedido: number;
  tipoEntrega: TipoEntrega;
  total: number;
  formaPagamento: FormaPagamento;
  /** Código secreto da página de acompanhamento (`/cardapio/pedido/:codigo`). */
  codigoAcompanhamento: string;
}

/** Mesmo enum do AcompanhamentoPedidoDto.Situacao do backend. */
export type SituacaoPedido = 'RECEBIDO' | 'EM_PREPARO' | 'PRONTO' | 'CONCLUIDO' | 'CANCELADO';

/** Espelha o AcompanhamentoPedidoDto do backend (sem telefone nem endereço). */
export interface AcompanhamentoPedido {
  numeroPedido: number;
  tipoEntrega: TipoEntrega;
  situacao: SituacaoPedido;
  nomeCliente: string | null;
  total: number;
  formaPagamento: FormaPagamento | null;
  dataPedido: string;
  dataAtualizacao: string;
  itens: { nome: string; quantidade: number }[];
  dataEntrega: string | null;
}

/** Texto da situação para o cliente. "Pronto" muda com o tipo de entrega. */
export function tituloDaSituacao(situacao: SituacaoPedido, tipo: TipoEntrega): string {
  const delivery = tipo === 'DELIVERY';
  switch (situacao) {
    case 'RECEBIDO':
      return 'Pedido recebido';
    case 'EM_PREPARO':
      return 'Em preparo';
    case 'PRONTO':
      return delivery ? 'Saiu para entrega' : 'Pronto para retirada';
    case 'CONCLUIDO':
      return delivery ? 'Entregue' : 'Retirado';
    case 'CANCELADO':
      return 'Cancelado';
  }
}

/** Situações em que o pedido não muda mais. */
export const SITUACOES_FINAIS: SituacaoPedido[] = ['CONCLUIDO', 'CANCELADO'];

const CHAVE_MEUS_PEDIDOS = 'easyeats.cardapio.pedidos';
const LIMITE_MEUS_PEDIDOS = 10;

/**
 * Códigos dos pedidos feitos NESTE aparelho, do mais novo para o mais antigo. É assim que cada cliente vê só
 * os próprios pedidos: a API não lista pedidos, só responde a quem tem o código aleatório de cada um.
 */
export class MeusPedidosUtil {
  static listar = (): string[] => {
    try {
      const salvos = JSON.parse(localStorage.getItem(CHAVE_MEUS_PEDIDOS) ?? '[]');
      return Array.isArray(salvos) ? salvos.filter((codigo) => typeof codigo === 'string') : [];
    } catch {
      return [];
    }
  };

  static adicionar = (codigo: string): void => {
    const codigos = [codigo, ...MeusPedidosUtil.listar().filter((salvo) => salvo !== codigo)];
    MeusPedidosUtil.salvar(codigos.slice(0, LIMITE_MEUS_PEDIDOS));
  };

  /** Esquece códigos que a API não conhece mais (404). */
  static remover = (codigo: string): void => {
    MeusPedidosUtil.salvar(MeusPedidosUtil.listar().filter((salvo) => salvo !== codigo));
  };

  private static salvar(codigos: string[]): void {
    try {
      localStorage.setItem(CHAVE_MEUS_PEDIDOS, JSON.stringify(codigos));
    } catch {
      // navegação anônima pode bloquear o localStorage: o acompanhamento pelo link continua funcionando
    }
  }
}

const API_URL = `${environment.apiUrl}/publico/cardapio`;

/** Rotas públicas (sem login) do cardápio digital aberto pelo QR Code. */
@Injectable({ providedIn: 'root' })
export class CardapioPublicoService {
  private http = inject(HttpClient);

  buscarCardapio(): Observable<CardapioPublico> {
    return this.http.get<CardapioPublico>(API_URL);
  }

  fazerPedido(pedido: PedidoCardapioPayload): Observable<PedidoCardapioCriado> {
    return this.http.post<PedidoCardapioCriado>(`${API_URL}/pedidos`, pedido);
  }

  /** GET /publico/cardapio/pedidos/{codigo}: situação do pedido; 404 se o código não existe. */
  acompanhar(codigo: string): Observable<AcompanhamentoPedido> {
    return this.http.get<AcompanhamentoPedido>(`${API_URL}/pedidos/${encodeURIComponent(codigo)}`);
  }

  /** POST /publico/cardapio/pedidos/{codigo}/confirmar-entrega: o cliente avisa que recebeu o delivery. */
  confirmarEntrega(codigo: string): Observable<AcompanhamentoPedido> {
    return this.http.post<AcompanhamentoPedido>(
      `${API_URL}/pedidos/${encodeURIComponent(codigo)}/confirmar-entrega`,
      {},
    );
  }
}
