using System;
using System.IO;
using Microsoft.Gaming.XboxGameBar;
using Windows.Data.Json;
using Windows.Storage;
using Windows.UI;
using Windows.UI.Core;
using Windows.UI.Text;
using Windows.UI.Xaml;
using Windows.UI.Xaml.Controls;
using Windows.UI.Xaml.Media;
using Windows.UI.Xaml.Media.Imaging;

namespace AWRunesBarra
{
    // A AW Runes escreve barra.json na pasta deste painel; aqui só se desenha o que lá vem.
    sealed class Barra : Grid
    {
        static readonly FontFamily Letra = new FontFamily("ms-appx:///Assets/Barlow700.ttf#Barlow Condensed"), Fina = new FontFamily("ms-appx:///Assets/Barlow600.ttf#Barlow Condensed SemiBold");
        static readonly string Ficheiro = Path.Combine(ApplicationData.Current.LocalFolder.Path, "barra.json"), Sinal = Path.Combine(ApplicationData.Current.LocalFolder.Path, "painel.json");
        readonly XboxGameBarWidget painel;
        readonly DispatcherTimer relogio = new DispatcherTimer { Interval = TimeSpan.FromMilliseconds(250) };
        readonly StackPanel linha = new StackPanel { Orientation = Orientation.Horizontal };
        readonly Border caixa;
        DateTime lido = DateTime.MinValue, dito = DateTime.MinValue;
        JsonObject dados;
        string desenhado = "";
        System.Collections.Generic.List<(TextBlock t, double ate, string depois)> tempos = new System.Collections.Generic.List<(TextBlock, double, string)>();

        public Barra(XboxGameBarWidget p)
        {
            painel = p;
            Background = new SolidColorBrush(Colors.Transparent);
            caixa = new Border { Child = linha, Height = 40, CornerRadius = new CornerRadius(6), Background = Cor("#F0090C12"), BorderThickness = new Thickness(0, 2, 0, 0), BorderBrush = Cor("#FF4D7DFF"), HorizontalAlignment = HorizontalAlignment.Left, VerticalAlignment = VerticalAlignment.Top };
            Children.Add(new Viewbox { Child = caixa, Stretch = Stretch.Uniform, StretchDirection = StretchDirection.DownOnly, HorizontalAlignment = HorizontalAlignment.Left, VerticalAlignment = VerticalAlignment.Top });
            relogio.Tick += (s, e) => Passo();
            painel.VisibleChanged += async (s, e) => { try { await Dispatcher.RunAsync(CoreDispatcherPriority.Normal, Acertar); } catch (Exception) { } };
            Loaded += (s, e) => Acertar();
        }

        public void Parar() { relogio.Stop(); }
        void Acertar() { if (painel.Visible) { relogio.Start(); Passo(); } else relogio.Stop(); }
        static double Agora() { return (DateTime.UtcNow - new DateTime(1970, 1, 1, 0, 0, 0, DateTimeKind.Utc)).TotalMilliseconds; }

        void Passo()
        {
            bool presa = painel.GameBarDisplayMode == XboxGameBarDisplayMode.PinnedOnly;
            Avisar(presa);
            try { var m = File.GetLastWriteTimeUtc(Ficheiro); if (m != lido) { dados = JsonObject.Parse(File.ReadAllText(Ficheiro)); lido = m; } } catch (Exception) { }
            bool viva = dados != null && dados.GetNamedBoolean("jogo", false) && Agora() - dados.GetNamedNumber("ts", 0) < 45000;
            string k = (viva ? lido.Ticks.ToString() : "vazia") + presa;
            if (k != desenhado) { desenhado = k; Desenhar(viva, presa); }
            foreach (var x in tempos) x.t.Text = Falta(x.ate, x.depois);
            double o = painel.RequestedOpacity; if (o > 1) o /= 100;
            Opacity = presa ? Math.Max(.2, Math.Min(1, o)) : 1;
        }

        // Diz à app que o painel está aberto e se ficou preso, para ela saber se falta algum passo.
        void Avisar(bool presa)
        {
            if ((DateTime.UtcNow - dito).TotalSeconds < 5) return; dito = DateTime.UtcNow;
            try { File.WriteAllText(Sinal, "{\"ts\":" + ((long)Agora()) + ",\"preso\":" + (painel.Pinned ? "true" : "false") + "}"); } catch (Exception) { }
        }

        void Desenhar(bool viva, bool presa)
        {
            linha.Children.Clear(); tempos.Clear();
            if (!viva)
            {
                caixa.Visibility = presa ? Visibility.Collapsed : Visibility.Visible;
                linha.Children.Add(Peca(Texto(dados == null ? "Open AW Runes, then pin this bar" : dados.GetNamedString("dica", "Pin this bar"), 18, "#FFF3F5FA", true)));
                return;
            }
            caixa.Visibility = Visibility.Visible; caixa.BorderBrush = Cor(dados.GetNamedString("cor", "#FF4D7DFF")); int n = 0;
            foreach (var v in dados.GetNamedArray("pecas", new JsonArray()))
            {
                var o = v.GetObject(); var l = new StackPanel { Orientation = Orientation.Horizontal, Spacing = 8, VerticalAlignment = VerticalAlignment.Center };
                string i = o.GetNamedString("i", ""), u = o.GetNamedString("u", ""), a = o.GetNamedString("a", ""), t = o.GetNamedString("t", ""), c = o.GetNamedString("c", "#FFF3F5FA"); double ate = o.GetNamedNumber("ate", 0);
                if (i != "") l.Children.Add(Imagem("ms-appx:///Assets/" + i + ".png", 20)); if (u.StartsWith("https://ddragon.leagueoflegends.com/")) l.Children.Add(Imagem(u, 28));
                foreach (var q in o.GetNamedArray("k", new JsonArray())) l.Children.Add(new Border { Background = Cor("#1CFFFFFF"), CornerRadius = new CornerRadius(3), Padding = new Thickness(7, 1, 7, 2), VerticalAlignment = VerticalAlignment.Center, Child = Texto(q.GetString(), 16, "#FFF3F5FA", true) });
                if (a != "") l.Children.Add(Texto(a, 15, "#FFA3ACBD", false));
                if (ate > 0) { var x = Texto(Falta(ate, t), 18, c, true); tempos.Add((x, ate, t)); l.Children.Add(x); } else if (t != "") l.Children.Add(Texto(t, 18, c, true));
                linha.Children.Add(Peca(l, n++ > 0));
            }
            if (n == 0) caixa.Visibility = Visibility.Collapsed;
        }

        static string Falta(double ate, string depois) { double s = Math.Floor((ate - Agora()) / 1000); return s <= 0 ? depois : Math.Floor(s / 60) + ":" + (s % 60).ToString("00"); }
        static Border Peca(UIElement e, bool risco = false) { return new Border { Child = e, Padding = new Thickness(13, 0, 13, 0), BorderBrush = Cor("#17FFFFFF"), BorderThickness = new Thickness(risco ? 1 : 0, 0, 0, 0) }; }
        static TextBlock Texto(string t, double z, string c, bool forte) { return new TextBlock { Text = t, FontSize = z, FontFamily = forte ? Letra : Fina, FontWeight = forte ? FontWeights.Bold : FontWeights.SemiBold, Foreground = Cor(c), VerticalAlignment = VerticalAlignment.Center }; }
        static Image Imagem(string u, double z) { return new Image { Source = new BitmapImage(new Uri(u)), Width = z, Height = z, VerticalAlignment = VerticalAlignment.Center }; }
        static SolidColorBrush Cor(string h)
        {
            h = h.TrimStart('#'); if (h.Length == 6) h = "FF" + h;
            uint v; if (h.Length != 8 || !uint.TryParse(h, System.Globalization.NumberStyles.HexNumber, null, out v)) v = 0xFFFFFFFF;
            return new SolidColorBrush(Color.FromArgb((byte)(v >> 24), (byte)(v >> 16), (byte)(v >> 8), (byte)v));
        }
    }
}
