namespace VectorRoute.Infrastructure.MapEngine;

/// <summary>
/// RNG determinista mulberry32, réplica exacta del usado en el prototipo (mapdata.js)
/// para que la misma semilla produzca la misma ciudad.
/// </summary>
public class Mulberry32(int seed)
{
    private uint _t = unchecked((uint)seed);

    public double Next()
    {
        unchecked
        {
            _t += 0x6D2B79F5;
            uint r = _t;
            r = (r ^ (r >> 15)) * (1u | r);
            r ^= r + ((r ^ (r >> 7)) * (61u | r));
            return (r ^ (r >> 14)) / 4294967296.0;
        }
    }
}
