import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { Observable, of, throwError } from 'rxjs';
import {
  AcompanhamentoPedido,
  CardapioPublicoService,
  MeusPedidosUtil,
} from '../cardapio-publico/cardapio-publico.service';
import { AcompanharPedido, etapasDoPedido } from './acompanhar-pedido';

function pedido(situacao: AcompanhamentoPedido['situacao'], tipoEntrega: AcompanhamentoPedido['tipoEntrega'] = 'DELIVERY'): AcompanhamentoPedido {
  return {
    numeroPedido: 42, tipoEntrega, situacao, nomeCliente: 'Maria', total: 51.8, formaPagamento: 'PIX',
    dataPedido: '2026-03-10T13:00:00', dataAtualizacao: '2026-03-10T13:10:00',
    itens: [{ nome: 'X-Burger', quantidade: 2 }], dataEntrega: null,
  };
}

describe('etapasDoPedido', () => {
  it('troca o texto de pronto e concluído conforme o tipo de entrega', () => {
    expect(etapasDoPedido('DELIVERY').map((e) => e.titulo)).toEqual([
      'Pedido recebido', 'Em preparo', 'Saiu para entrega', 'Entregue',
    ]);
    expect(etapasDoPedido('RETIRADA').map((e) => e.titulo)).toEqual([
      'Pedido recebido', 'Em preparo', 'Pronto para retirada', 'Retirado',
    ]);
  });
});

describe('AcompanharPedido', () => {
  let fixture: ComponentFixture<AcompanharPedido>;
  let component: AcompanharPedido;
  let acompanhar: ReturnType<typeof vi.fn>;
  let confirmarEntrega: ReturnType<typeof vi.fn>;

  async function criar(resposta: Observable<AcompanhamentoPedido>) {
    localStorage.clear();
    acompanhar = vi.fn().mockReturnValue(resposta);
    confirmarEntrega = vi.fn().mockReturnValue(of(pedido('CONCLUIDO')));
    TestBed.configureTestingModule({
      imports: [AcompanharPedido],
      providers: [
        provideRouter([]),
        { provide: CardapioPublicoService, useValue: { acompanhar, confirmarEntrega } },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ codigo: 'abc-123' }) } } },
      ],
    });
    fixture = TestBed.createComponent(AcompanharPedido);
    component = fixture.componentInstance;
    await fixture.whenStable();
  }

  const texto = () => (fixture.nativeElement as HTMLElement).textContent ?? '';

  it('busca pelo código da URL e marca a etapa atual', async () => {
    await criar(of(pedido('EM_PREPARO')));

    expect(acompanhar).toHaveBeenCalledWith('abc-123');
    expect(component.etapaAtual()).toBe(1);
    expect(texto()).toContain('Pedido #42');
    expect(texto()).toContain('Em preparo');
    expect(texto()).toContain('2× X-Burger');
    const atual = (fixture.nativeElement as HTMLElement).querySelector('.etapa.atual');
    expect(atual?.textContent).toContain('Em preparo');
  });

  it('pedido pronto de delivery aparece como saiu para entrega', async () => {
    await criar(of(pedido('PRONTO')));

    expect(component.etapaAtual()).toBe(2);
    expect((fixture.nativeElement as HTMLElement).querySelector('.etapa.atual')?.textContent).toContain(
      'Saiu para entrega',
    );
  });

  it('guarda o código neste aparelho para aparecer em "Seus pedidos" no cardápio', async () => {
    await criar(of(pedido('RECEBIDO')));

    expect(MeusPedidosUtil.listar()).toEqual(['abc-123']);
  });

  it('pedido entregue sai de "Seus pedidos" no cardápio', async () => {
    await criar(of(pedido('CONCLUIDO')));

    expect(MeusPedidosUtil.listar()).toEqual([]);
  });

  it('o botão "Recebi meu pedido" só aparece no delivery pronto e confirma a entrega', async () => {
    await criar(of(pedido('EM_PREPARO')));
    expect(component.podeConfirmarEntrega()).toBe(false);

    component.pedido.set(pedido('PRONTO', 'RETIRADA'));
    expect(component.podeConfirmarEntrega()).toBe(false);

    component.pedido.set(pedido('PRONTO'));
    fixture.detectChanges();
    expect(texto()).toContain('Recebi meu pedido');

    vi.spyOn(window, 'confirm').mockReturnValue(true);
    component.confirmarEntrega();

    expect(confirmarEntrega).toHaveBeenCalledWith('abc-123');
    expect(component.pedido()?.situacao).toBe('CONCLUIDO');
    expect(component.podeConfirmarEntrega()).toBe(false);
  });

  it('pedido cancelado mostra o aviso no lugar das etapas', async () => {
    await criar(of(pedido('CANCELADO')));

    expect(texto()).toContain('Pedido cancelado');
    expect((fixture.nativeElement as HTMLElement).querySelector('.etapas')).toBeNull();
  });

  it('código inexistente (404) mostra pedido não encontrado', async () => {
    await criar(throwError(() => new HttpErrorResponse({ status: 404 })));

    expect(component.naoEncontrado()).toBe(true);
    expect(texto()).toContain('Pedido não encontrado');
  });
});
