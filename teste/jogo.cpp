// Faz de jogo: DirectX 11 em ecrã inteiro exclusivo, pinta tudo de vermelho durante 60 segundos.
#include <windows.h>
#include <d3d11.h>
#include <cstdio>
#include <cstring>
LRESULT CALLBACK P(HWND h, UINT m, WPARAM w, LPARAM l) { return DefWindowProcW(h, m, w, l); }
int main(int n, char** g) { const char* modo = n > 1 ? g[1] : "exclusivo"; bool sl = !strcmp(modo, "semlimites"), flip = !strcmp(modo, "flip");
  WNDCLASSW c{}; c.lpfnWndProc = P; c.hInstance = GetModuleHandleW(0); c.lpszClassName = L"jogo"; RegisterClassW(&c); int W = GetSystemMetrics(0), H = GetSystemMetrics(1);
  HWND h = CreateWindowExW(WS_EX_TOPMOST, L"jogo", L"jogo", WS_POPUP | WS_VISIBLE, 0, 0, W, H, 0, 0, c.hInstance, 0); SetForegroundWindow(h);
  DXGI_SWAP_CHAIN_DESC d{}; d.BufferCount = 2; d.BufferDesc.Width = W; d.BufferDesc.Height = H; d.BufferDesc.Format = DXGI_FORMAT_R8G8B8A8_UNORM; d.BufferUsage = DXGI_USAGE_RENDER_TARGET_OUTPUT; d.OutputWindow = h; d.SampleDesc.Count = 1; d.Windowed = TRUE; if (flip) d.SwapEffect = DXGI_SWAP_EFFECT_FLIP_DISCARD; d.Flags = DXGI_SWAP_CHAIN_FLAG_ALLOW_MODE_SWITCH;
  IDXGISwapChain* s = 0; ID3D11Device* v = 0; ID3D11DeviceContext* x = 0; const char* q = "placa"; HRESULT r = D3D11CreateDeviceAndSwapChain(0, D3D_DRIVER_TYPE_HARDWARE, 0, 0, 0, 0, D3D11_SDK_VERSION, &d, &s, &v, 0, &x);
  if (FAILED(r)) { q = "warp"; r = D3D11CreateDeviceAndSwapChain(0, D3D_DRIVER_TYPE_WARP, 0, 0, 0, 0, D3D11_SDK_VERSION, &d, &s, &v, 0, &x); } if (FAILED(r)) { printf("sem DirectX %lx\n", r); return 1; }
  HRESULT e = sl ? 0 : s->SetFullscreenState(TRUE, 0); s->ResizeBuffers(0, 0, 0, DXGI_FORMAT_UNKNOWN, d.Flags); ID3D11Texture2D* t = 0; ID3D11RenderTargetView* a = 0; s->GetBuffer(0, __uuidof(ID3D11Texture2D), (void**)&t); v->CreateRenderTargetView(t, 0, &a);
  { IDXGIDevice* z = 0; IDXGIAdapter* y = 0; DXGI_ADAPTER_DESC w{}; v->QueryInterface(__uuidof(IDXGIDevice), (void**)&z); z->GetAdapter(&y); y->GetDesc(&w); printf("[%ls] ", w.Description); }
  printf("%s ecra-inteiro=%lx %dx%d\n", q, e, W, H); fflush(stdout); float k[4] = {1, 0, 0, 1}; DWORD i = GetTickCount(), u = i;
  while (GetTickCount() - i < 40000) { MSG m; while (PeekMessageW(&m, 0, 0, 0, PM_REMOVE)) DispatchMessageW(&m); x->OMSetRenderTargets(1, &a, 0); x->ClearRenderTargetView(a, k); HRESULT p = s->Present(1, 0);
    if (GetTickCount() - u > 1000) { u = GetTickCount(); BOOL f = 0; s->GetFullscreenState(&f, 0); printf("inteiro=%d present=%lx foco=%d\n", f, p, GetForegroundWindow() == h); fflush(stdout); } Sleep(8); }
}
