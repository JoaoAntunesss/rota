using System;
using Microsoft.Gaming.XboxGameBar;
using Windows.ApplicationModel.Activation;
using Windows.UI.ViewManagement;
using Windows.UI.Xaml;
using Windows.UI.Xaml.Controls;

namespace AWRunesBarra
{
    // Um só ecrã: a barra, que a Game Bar do Windows mostra. Não lê o jogo nem fala com ele.
    sealed partial class App : Application
    {
        XboxGameBarWidget painel;
        public App() { InitializeComponent(); }

        protected override void OnActivated(IActivatedEventArgs args)
        {
            var a = args as XboxGameBarWidgetActivatedEventArgs;
            if (a == null || !a.IsLaunchActivation) return;
            var j = Window.Current;
            var moldura = new Frame();
            j.Content = moldura;
            painel = new XboxGameBarWidget(a, j.CoreWindow, moldura);
            var barra = new Barra(painel);
            moldura.Content = new Page { Content = barra, Background = null };
            j.Closed += (s, e) => { barra.Parar(); painel = null; };
            j.Activate();
        }

        // Aberta fora da Game Bar não há nada para mostrar.
        protected override async void OnLaunched(LaunchActivatedEventArgs e)
        {
            Window.Current.Content = new Page();
            Window.Current.Activate();
            await ApplicationView.GetForCurrentView().TryConsolidateAsync();
        }
    }
}
