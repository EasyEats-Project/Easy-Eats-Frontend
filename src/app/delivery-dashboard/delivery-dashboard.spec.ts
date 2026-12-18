import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { Comanda, ComandaService } from '../comandas/comanda.service';
import { VendaResumo, VendaService } from '../vendas/venda.service';
import { DeliveryDashboard, situacaoNaCozinha } from './delivery-dashboard';

function venda(id: number, tipo: VendaResumo['tipo'], nome: string, valorTotal = 40): VendaResumo {
  return {
    id, tipo, mesaId: null, numeroMesa: null, status: 'ABERTA', nomeCliente: nome, usuarioAbertura: 'cardapio-digital',
    dataAbertura: '2026-03-10T13:00:00', usuarioFechamento: null, dataFechamento: null, valorTotal,
    telefoneCliente: '11977776666', enderecoEntrega: 'Rua A, 10, Centro', formaPagamentoPrevista: 'PIX',
    trocoPara: null, origem: 'CARDAPIO_DIGITAL',
  };
}

function comanda(id: number, vendaId: number, status: Comanda['status']): Comanda {
  return {
    id, status, valorTotal: 40, dataCriacao: null, dataAlteracao: null, mesa: null, nomeCliente: null,
    observacao: null, vendaId, tipoVenda: 'DELIVERY', itens: [],
  };
}

describe('situacaoNaCozinha', () => {
  it('aguardando vence em preparo, e só fica pronto com tudo finalizado', () => {
    expect(situacaoNaCozinha([comanda(1, 1, 'ABERTO'), comanda(2, 1, 'EM_PREPARO')])).toBe('AGUARDANDO');
    expect(situacaoNaCozinha([comanda(1, 1, 'EM_PREPARO'), comanda(2, 1, 'FINALIZADO')])).toBe('EM_PREPARO');
    expect(situacaoNaCozinha([comanda(1, 1, 'FINALIZADO'), comanda(2, 1, 'CANCELADO')])).toBe('PRONTO');
    expect(situacaoNaCozinha([comanda(1, 1, 'CANCELADO')])).toBe('SEM_ITENS');
  });
});

describe('DeliveryDashboard', () => {
  let fixture: ComponentFixture<DeliveryDashboard>;
  let component: DeliveryDashboard;
  let vendaService: {
    abertas: ReturnType<typeof vi.fn>;
    listar: ReturnType<typeof vi.fn>;
    marcarEntregue: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    vendaService = {
      marcarEntregue: vi.fn().mockReturnValue(of({})),
      abertas: vi.fn().mockReturnValue(
        of([venda(10, 'DELIVERY', 'João', 40), venda(11, 'RETIRADA', 'Maria'), venda(12, 'DELIVERY', 'Ana', 25)]),
      ),
      listar: vi.fn().mockReturnValue(
        of({ itens: [venda(10, 'DELIVERY', 'João')], total: 1, pagina: 0, tamanho: 20, totalPaginas: 1 }),
      ),
    };
    TestBed.configureTestingModule({
      imports: [DeliveryDashboard],
      providers: [
        provideRouter([]),
        { provide: VendaService, useValue: vendaService },
        {
          provide: ComandaService,
          useValue: { listar: vi.fn().mockReturnValue(of([comanda(1, 10, 'EM_PREPARO'), comanda(2, 12, 'FINALIZADO')])) },
        },
      ],
    });
    fixture = TestBed.createComponent(DeliveryDashboard);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  const texto = () => (fixture.nativeElement as HTMLElement).textContent ?? '';

  it('mostra só os pedidos de delivery em aberto, com a situação na cozinha', () => {
    expect(component.abertos().map((v) => v.nomeCliente)).toEqual(['João', 'Ana']);
    expect(component.totalNaCozinha()).toBe(1);
    expect(component.totalProntos()).toBe(1);
    expect(component.valorEmAberto()).toBe(65);
    expect(texto()).toContain('Em preparo');
    expect(texto()).toContain('Pronto para entrega');
    expect(texto()).not.toContain('Maria');
  });

  it('busca o histórico só do delivery, a partir da página 0', () => {
    expect(vendaService.listar).toHaveBeenCalledWith(
      expect.objectContaining({ tipo: 'DELIVERY' }),
      0,
      20,
    );
  });

  it('só o pedido pronto tem "Marcar como entregue", e entregue vira selo', () => {
    const [joao, ana] = component.abertos();

    expect(component.podeMarcarEntregue(joao)).toBe(false); // em preparo
    expect(component.podeMarcarEntregue(ana)).toBe(true); // pronto
    expect(texto()).toContain('Marcar como entregue');

    component.marcarEntregue(ana);

    expect(vendaService.marcarEntregue).toHaveBeenCalledWith(12);
    expect(component.sucesso()).toContain('#12');
    expect(component.situacao({ ...ana, dataEntrega: '2026-03-10T13:40:00' })).toBe('ENTREGUE');
  });

  it('troca de página pede a página nova à API', () => {
    component.irParaPagina(1);

    expect(vendaService.listar).toHaveBeenLastCalledWith(expect.objectContaining({ tipo: 'DELIVERY' }), 1, 20);
  });
});
