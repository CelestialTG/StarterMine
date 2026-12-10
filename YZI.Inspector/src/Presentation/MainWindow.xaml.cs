using System.Windows;
using System.Windows.Media.Animation;
using YZI.Inspector.Presentation.ViewModels;

namespace YZI.Inspector.Presentation;

public partial class MainWindow : Window
{
    public MainWindow()
    {
        InitializeComponent();

        Loaded += (_, _) =>
        {
            if (DataContext is MainViewModel vm)
                vm.CurrentViewModelChanged += AnimatePageTransition;
        };
    }

    /// <summary>Soft fade + slide when the active page changes.</summary>
    private void AnimatePageTransition()
    {
        PageHost.BeginAnimation(UIElement.OpacityProperty, new DoubleAnimation(0, 1,
            new Duration(TimeSpan.FromMilliseconds(180)))
        {
            EasingFunction = new QuadraticEase { EasingMode = EasingMode.EaseOut }
        });

        var transform = PageHost.RenderTransform as System.Windows.Media.TranslateTransform;
        if (transform == null)
        {
            transform = new System.Windows.Media.TranslateTransform();
            PageHost.RenderTransform = transform;
        }

        transform.BeginAnimation(System.Windows.Media.TranslateTransform.YProperty, new DoubleAnimation(10, 0,
            new Duration(TimeSpan.FromMilliseconds(200)))
        {
            EasingFunction = new QuadraticEase { EasingMode = EasingMode.EaseOut }
        });
    }
}
