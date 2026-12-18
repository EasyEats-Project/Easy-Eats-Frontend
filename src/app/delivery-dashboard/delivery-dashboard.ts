import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { forkJoin, interval } from 'rxjs';
import { CarregandoComponent } from '../../components/carregando/carregando';
import { FiltroPeriodoComponent } from '../../components/filtro-periodo/filtro-periodo';
import { PaginacaoComponent } from '../../components/paginacao/paginacao';
import { Comanda, ComandaService } from '../comandas/comanda.service';
import { Pagina } from '../caixa/caixa.service';
import { FormatarTelefoneUtil } from '../utils/formatarTelefoneUtil';
import { MensagemErroApiUtil } from '../utils/mensagemErroApiUtil';
import { Periodo } from '../utils/periodoUtil';
import {
  FORMA_PAGAMENTO_LABEL,
  STATUS_VENDA_LABEL,
  StatusVenda,
  VendaResumo,
  VendaService,
} from '../vendas/venda.service';

/** Onde o pedido de delivery está na cozinha. */
export type SituacaoCozinha = 'AGUARDANDO' | 'EM_PREPARO' | 'PRONTO' | 'SEM_ITENS';

/** Situação mostrada na tela: a da cozinha, ou entregue depois que a entrega foi marcada. */
export type SituacaoDelivery = SituacaoCozinha | 'ENTREGUE';

export const SITUACAO_DELIVERY_LABEL: Record<SituacaoDelivery, string> = {
  AGUARDANDO: 'Aguardando cozinha',
  EM_PREPARO: 'Em preparo',
  PRONTO: 'Pronto para entrega',
  SEM_ITENS: 'Sem itens',
  ENTREGUE: 'Entregue',
};

const CLASSE_SITUACAO: Record<SituacaoDelivery, string> = {
  AGUARDANDO: 'info',
  EM_PREPARO: 'laranja',
  PRONTO: 'aviso',
  SEM_ITENS: 'neutro',
  ENTREGUE: 'sucesso',
};

const CLASSE_STATUS_VENDA: Record<StatusVenda, string> = {
  ABERTA: 'info',
  FINALIZADA: 'sucesso',
  CANCELADA: 'erro',
};

const INTERVALO_ATUALIZACAO_MS = 30000;
const TAMANHO_PAGINA = 20;

/**
 * Situação de uma venda de delivery na cozinha, pelas comandas dela (as canceladas não contam):
 * alguma aguardando, senão alguma em preparo, senão todas finalizadas (pronto).
 */
export function situacaoNaCozinha(comandas: Comanda[]): SituacaoCozinha {
  const ativas = comandas.filter((comanda) => comanda.status !== 'CANCELADO');
  if (ativas.length === 0) return 'SEM_ITENS';
  if (ativas.some((comanda) => comanda.status === 'ABERTO')) return 'AGUARDANDO';
  if (ativas.some((comanda) => comanda.status === 'EM_PREPARO')) return 'EM_PREPARO';
  return 'PRONTO';
}

/**
 * Pedidos de delivery do cardápio online, só para Administrador e Gerente.
 * Em aberto: GET /vendas/abertas (filtrado por DELIVERY) e GET /pedido, para a situação na cozinha.
 * Histórico: GET /vendas?tipo=DELIVERY, paginado pela API.
 */
@Component({
  selector: 'app-delivery-dashboard',
  standalone: true,
  imports: [CurrencyPipe, DatePipe, RouterLink, CarregandoComponent, FiltroPeriodoComponent, PaginacaoComponent],
  templateUrl: './delivery-dashboard.html',
  styleUrl: './delivery-dashboard.scss',
})
export class DeliveryDashboard implements OnInit {
  private vendaService = inject(VendaService);
  private comandaService = inject(ComandaService);
  private destroyRef = inject(DestroyRef);

  readonly formaLabel = FORMA_PAGAMENTO_LABEL;
  readonly statusVendaLabel = STATUS_VENDA_LABEL;
  readonly classeStatusVenda = CLASSE_STATUS_VENDA;
  readonly situacaoLabel = SITUACAO_DELIVERY_LABEL;
  readonly classeSituacao = CLASSE_SITUACAO;
  readonly formatarTelefone = FormatarTelefoneUtil.formatar;

  carregandoAbertos = signal(true);
  carregandoHistorico = signal(true);
  erro = signal<string | null>(null);
  sucesso = signal<string | null>(null);
  entregandoId = signal<number | null>(null);

  abertos = signal<VendaResumo[]>([]);
  comandasPorVenda = signal<ReadonlyMap<number, Comanda[]>>(new Map());

  periodo = signal<Periodo | null>(null);
  pagina = signal(0);
  historico = signal<Pagina<VendaResumo> | null>(null);

  totalNaCozinha = computed(
    () => this.abertos().filter((venda) => ['AGUARDANDO', 'EM_PREPARO'].includes(this.situacao(venda))).length,
  );
  totalProntos = computed(() => this.abertos().filter((venda) => this.situacao(venda) === 'PRONTO').length);
  totalEntregues = computed(() => this.abertos().filter((venda) => this.situacao(venda) === 'ENTREGUE').length);
  valorEmAberto = computed(() => this.abertos().reduce((total, venda) => total + venda.valorTotal, 0));

  ngOnInit(): void {
    this.carregarAbertos();
    interval(INTERVALO_ATUALIZACAO_MS)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.carregarAbertos(false));
  }

  atualizar(): void {
    this.carregarAbertos();
    this.carregarHistorico();
  }

  carregarAbertos(mostrarCarregando = true): void {
    if (mostrarCarregando) {
      this.carregandoAbertos.set(true);
    }

    forkJoin({
      abertas: this.vendaService.abertas(),
      comandas: this.comandaService.listar(),
    }).subscribe({
      next: ({ abertas, comandas }) => {
        this.abertos.set(abertas.filter((venda) => venda.tipo === 'DELIVERY'));
        this.comandasPorVenda.set(this.agruparPorVenda(comandas));
        this.carregandoAbertos.set(false);
      },
      error: (erro) => {
        this.erro.set(MensagemErroApiUtil.extrair(erro, 'Não foi possível carregar os pedidos de delivery.'));
        this.carregandoAbertos.set(false);
      },
    });
  }

  aoMudarPeriodo(periodo: Periodo): void {
    this.periodo.set(periodo);
    this.pagina.set(0);
    this.carregarHistorico();
  }

  irParaPagina(pagina: number): void {
    this.pagina.set(pagina);
    this.carregarHistorico();
  }

  carregarHistorico(): void {
    const periodo = this.periodo();
    if (!periodo) return;

    this.carregandoHistorico.set(true);
    this.vendaService
      .listar({ tipo: 'DELIVERY', inicio: periodo.inicio, fim: periodo.fim }, this.pagina(), TAMANHO_PAGINA)
      .subscribe({
        next: (pagina) => {
          this.historico.set(pagina);
          this.carregandoHistorico.set(false);
        },
        error: (erro) => {
          this.erro.set(MensagemErroApiUtil.extrair(erro, 'Não foi possível carregar o histórico de delivery.'));
          this.carregandoHistorico.set(false);
        },
      });
  }

  situacao(venda: VendaResumo): SituacaoDelivery {
    if (venda.dataEntrega) return 'ENTREGUE';
    return situacaoNaCozinha(this.comandasPorVenda().get(venda.id) ?? []);
  }

  /** Só depois que a cozinha terminou: antes disso a API recusa com 422. */
  podeMarcarEntregue(venda: VendaResumo): boolean {
    return this.situacao(venda) === 'PRONTO';
  }

  marcarEntregue(venda: VendaResumo): void {
    if (this.entregandoId() !== null) return;

    this.entregandoId.set(venda.id);
    this.erro.set(null);
    this.vendaService.marcarEntregue(venda.id).subscribe({
      next: () => {
        this.entregandoId.set(null);
        this.mostrarSucesso(`Pedido #${venda.id} marcado como entregue. Receba o pagamento na conta.`);
        this.carregarAbertos(false);
      },
      error: (erro) => {
        this.entregandoId.set(null);
        this.erro.set(MensagemErroApiUtil.extrair(erro, 'Não foi possível marcar o pedido como entregue.'));
      },
    });
  }

  private mostrarSucesso(mensagem: string): void {
    this.sucesso.set(mensagem);
    setTimeout(() => this.sucesso.set(null), 4000);
  }

  private agruparPorVenda(comandas: Comanda[]): Map<number, Comanda[]> {
    const mapa = new Map<number, Comanda[]>();
    for (const comanda of comandas) {
      if (comanda.vendaId == null) continue;
      mapa.set(comanda.vendaId, [...(mapa.get(comanda.vendaId) ?? []), comanda]);
    }
    return mapa;
  }
}
