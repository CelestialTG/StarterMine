using System.Reflection;

namespace YZI.Inspector.Core.DependencyInjection;

/// <summary>
/// Minimal constructor-injection container: register types, resolve with
/// automatic constructor wiring. No external dependencies, fully deterministic.
/// </summary>
public sealed class ServiceRegistry
{
    private readonly Dictionary<Type, Registration> _registrations = new();
    private readonly Dictionary<Type, object> _singletons = new();
    private readonly object _gate = new();

    private sealed class Registration
    {
        public Type Implementation { get; init; } = typeof(object);
        public Func<ServiceRegistry, object>? Factory { get; init; }
        public bool Singleton { get; init; }
    }

    public ServiceRegistry AddSingleton<TService, TImplementation>() where TImplementation : class, TService
    {
        lock (_gate) _registrations[typeof(TService)] = new Registration { Implementation = typeof(TImplementation), Singleton = true };
        return this;
    }

    public ServiceRegistry AddSingleton<TService>(Func<ServiceRegistry, TService> factory) where TService : class
    {
        lock (_gate) _registrations[typeof(TService)] = new Registration { Factory = r => factory(r), Singleton = true };
        return this;
    }

    public ServiceRegistry AddSingleton<TService>(TService instance) where TService : class
    {
        lock (_gate)
        {
            _registrations[typeof(TService)] = new Registration { Implementation = typeof(TService), Singleton = true };
            _singletons[typeof(TService)] = instance;
        }
        return this;
    }

    public ServiceRegistry AddSingleton<TImplementation>() where TImplementation : class
    {
        lock (_gate) _registrations[typeof(TImplementation)] = new Registration { Implementation = typeof(TImplementation), Singleton = true };
        return this;
    }

    public ServiceRegistry AddTransient<TService, TImplementation>() where TImplementation : class, TService
    {
        lock (_gate) _registrations[typeof(TService)] = new Registration { Implementation = typeof(TImplementation), Singleton = false };
        return this;
    }

    public ServiceRegistry AddTransient<TImplementation>() where TImplementation : class
    {
        lock (_gate) _registrations[typeof(TImplementation)] = new Registration { Implementation = typeof(TImplementation), Singleton = false };
        return this;
    }

    public bool IsRegistered(Type serviceType)
    {
        lock (_gate) return _registrations.ContainsKey(serviceType);
    }

    public TService Resolve<TService>() => (TService)Resolve(typeof(TService));

    public object Resolve(Type serviceType)
    {
        Registration? reg;
        lock (_gate) _registrations.TryGetValue(serviceType, out reg);

        if (reg == null)
        {
            if (serviceType.IsClass && !serviceType.IsAbstract)
                return CreateInstance(serviceType);
            throw new InvalidOperationException($"Service '{serviceType.FullName}' is not registered.");
        }

        if (reg.Singleton)
        {
            lock (_gate)
            {
                if (_singletons.TryGetValue(serviceType, out var existing)) return existing;
                var created = reg.Factory != null ? reg.Factory(this) : CreateInstance(reg.Implementation);
                _singletons[serviceType] = created;
                return created;
            }
        }

        return reg.Factory != null ? reg.Factory(this) : CreateInstance(reg.Implementation);
    }

    private object CreateInstance(Type type)
    {
        var ctor = type.GetConstructors(BindingFlags.Public | BindingFlags.Instance)
            .OrderByDescending(c => c.GetParameters().Length)
            .FirstOrDefault()
            ?? throw new InvalidOperationException($"Type '{type.FullName}' has no public constructor.");

        var parameters = ctor.GetParameters();
        var args = new object[parameters.Length];
        for (var i = 0; i < parameters.Length; i++)
        {
            var p = parameters[i];
            if (IsResolvable(p.ParameterType))
                args[i] = Resolve(p.ParameterType);
            else if (p.HasDefaultValue)
                args[i] = p.DefaultValue!;
            else
                throw new InvalidOperationException(
                    $"Cannot resolve parameter '{p.Name}' of type '{p.ParameterType.FullName}' for '{type.FullName}'.");
        }

        return ctor.Invoke(args);
    }

    private bool IsResolvable(Type type) =>
        _registrations.ContainsKey(type) || (type.IsClass && !type.IsAbstract);
}
