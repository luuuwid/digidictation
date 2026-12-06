<?php
declare(strict_types=1);
namespace App;

final class Router
{
    private array $routes = [];

    public function add(string $method, string $pattern, callable $handler): void
    {
        $re = '#^' . preg_replace('#\{(\w+)\}#', '(?P<$1>[^/]+)', $pattern) . '$#';
        $this->routes[] = [$method, $re, $handler];
    }

    public function dispatch(string $method, string $path): void
    {
        foreach ($this->routes as [$m, $re, $h]) {
            if ($m === $method && preg_match($re, $path, $mt)) {
                $h(array_filter($mt, 'is_string', ARRAY_FILTER_USE_KEY));
                return;
            }
        }
        Http::fail('Hindi nahanap', 404);
    }
}
