import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { Subscription, interval } from 'rxjs';
import { CarregandoComponent } from '../../components/carregando/carregando';
import {
  AcompanhamentoPedido,
  CardapioPublicoService,
  MeusPedidosUtil,
  SITUACOES_FINAIS,
  SituacaoPedido,
  TipoEntrega,
} from '../cardapio-publico/cardapio-publico.service';
import { MensagemErroApiUtil } from '../utils/mensagemErroApiUtil';
import { FORMA_PAGAMENTO_LABEL } from '../vendas/venda.service';

const INTERVALO_ATUALIZACAO_MS = 15000;

interface Etapa {
  situacao: SituacaoPedido;
  titulo: string;
  icone: string;
}

/** Etapas mostradas ao cliente, na ordem. O texto de "pronto" e "concluído" muda com o tipo de entrega. */
export function etapasDoPedido(tipo: TipoEntrega): Etapa[] {
  const delivery = tipo === 'DELIVERY';
  return [
    { situacao: 'RECEBIDO', titulo: 'Pedido recebido', icone: 'bi-receipt' },
    { situacao: 'EM_PREPARO', titulo: 'Em preparo', icone: 'bi-fire' },
    {
      situacao: 'PRONTO',
      titulo: delivery ? 'Saiu para entrega' : 'Pronto para retirada',
      icone: delivery ? 'bi-scooter' : 'bi-bag-check',
    },
    { situacao: 'CONCLUIDO', titulo: delivery ? 'Entregue' : 'Retirado', icone: 'bi-check-circle' },
  ];
}

/**
 * Página pública (sem login) aberta pelo botão "Acompanhar pedido" do cardápio digital.
 * Usa GET /publico/cardapio/pedidos/{codigo} e atualiza sozinha a cada 15 segundos até o pedido terminar.
 */
@Component({
  selector: 'app-acompanhar-pedido',
  standalone: true,
  imports: [CurrencyPipe, DatePipe, RouterLink, CarregandoComponent],
  templateUrl: './acompanhar-pedido.html',
  styleUrl: './acompanhar-pedido.scss',
})
export class AcompanharPedido implements OnInit {
  private service = inject(CardapioPublicoService);
  private route = inject(ActivatedRoute);
  private destroyRef = inject(DestroyRef);
  private title = inject(Title);

  readonly formaLabel = FORMA_PAGAMENTO_LABEL;

  carregando = signal(true);
  erro = signal<string | null>(null);
  naoEncontrado = signal(false);
  pedido = signal<AcompanhamentoPedido | null>(null);

  etapas = computed(() => {
    const pedido = this.pedido();
    return pedido ? etapasDoPedido(pedido.tipoEntrega) : [];
  });

  /** Posição da etapa atual (0 a 3). Cancelado não tem posição. */
  etapaAtual = computed(() => {
    const pedido = this.pedido();
    if (!pedido) return -1;
    return this.etapas().findIndex((etapa) => etapa.situacao === pedido.situacao);
  });

  confirmando = signal(false);

  /** O cliente só confirma o delivery que já saiu da cozinha. */
  podeConfirmarEntrega = computed(() => {
    const pedido = this.pedido();
    return pedido?.tipoEntrega === 'DELIVERY' && pedido.situacao === 'PRONTO';
  });

  private codigo = '';
  private atualizacao?: Subscription;

  ngOnInit(): void {
    this.title.setTitle('Acompanhar pedido');
    this.codigo = this.route.snapshot.paramMap.get('codigo') ?? '';
    this.carregar();
    this.atualizacao = interval(INTERVALO_ATUALIZACAO_MS)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.carregar(false));
  }

  carregar(mostrarCarregando = true): void {
    if (mostrarCarregando) {
      this.carregando.set(true);
    }

    this.service.acompanhar(this.codigo).subscribe({
      next: (pedido) => this.aplicar(pedido),
      error: (erro) => {
        this.carregando.set(false);
        if (erro instanceof HttpErrorResponse && erro.status === 404) {
          this.naoEncontrado.set(true);
          MeusPedidosUtil.remover(this.codigo);
          this.atualizacao?.unsubscribe();
          return;
        }
        this.erro.set(MensagemErroApiUtil.extrair(erro, 'Não foi possível consultar o pedido agora.'));
      },
    });
  }

  confirmarEntrega(): void {
    if (this.confirmando() || !confirm('Confirma que você recebeu o pedido?')) {
      return;
    }

    this.confirmando.set(true);
    this.service.confirmarEntrega(this.codigo).subscribe({
      next: (pedido) => {
        this.confirmando.set(false);
        this.aplicar(pedido);
      },
      error: (erro) => {
        this.confirmando.set(false);
        this.erro.set(MensagemErroApiUtil.extrair(erro, 'Não foi possível confirmar a entrega agora.'));
      },
    });
  }

  private aplicar(pedido: AcompanhamentoPedido): void {
    this.pedido.set(pedido);
    this.erro.set(null);
    this.carregando.set(false);
    if (SITUACOES_FINAIS.includes(pedido.situacao)) {
      // Entregue ou cancelado: sai de "Seus pedidos em andamento" no cardápio. O link continua abrindo.
      MeusPedidosUtil.remover(this.codigo);
      this.atualizacao?.unsubscribe();
      return;
    }
    // Quem abriu o link (inclusive pelo WhatsApp) passa a ver o pedido em "Seus pedidos" no cardápio
    MeusPedidosUtil.adicionar(this.codigo);
  }
}
