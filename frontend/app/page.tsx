"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  ArrowRight,
  Store,
  Zap,
  Shield,
  Palette,
  BarChart3,
  Sparkles,
  CheckCircle2,
  Globe,
  Users,
  Menu,
  X,
  Star,
  Check,
  Rocket,
  Target,
  Award,
  Heart,
} from "lucide-react";

// Register GSAP plugins
if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

export default function LandingPage() {
  const router = useRouter();
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Redirect to storefront if user is logged in
  useEffect(() => {
    if (typeof window !== "undefined") {
      const authStorage = localStorage.getItem("auth-storage");
      if (authStorage) {
        try {
          const { state } = JSON.parse(authStorage);
          if (state?.tokens?.accessToken) {
            // User is logged in, redirect to storefront
            router.push("/shop");
            return;
          }
        } catch (error) {
          // Invalid storage, continue to landing page
        }
      }
    }
  }, [router]);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <div className="min-h-screen bg-white">
      <Navbar isScrolled={isScrolled} mobileMenuOpen={mobileMenuOpen} setMobileMenuOpen={setMobileMenuOpen} />
      <HeroSection />
      <BentoGridSection />
      <FeaturesSection />
      <ProductHighlightSection />
      <TestimonialsSection />
      <PricingSection />
      <CTASection />
      <Footer />
    </div>
  );
}


// Navbar Component
function Navbar({ isScrolled, mobileMenuOpen, setMobileMenuOpen }: any) {
  const router = useRouter();

  return (
    <nav
      className={`fixed top-0 w-full z-50 transition-all duration-300 ${
        isScrolled ? "bg-white/95 backdrop-blur-lg shadow-sm" : "bg-transparent"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-20">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-[#FF5872] rounded-lg flex items-center justify-center">
              <Store className="h-6 w-6 text-white" />
            </div>
            <span className="text-2xl font-bold text-[#111111]">ShopifySaaS</span>
          </div>
          
          <div className="hidden md:flex items-center space-x-8">
            <a href="#home" className="text-[#555555] hover:text-[#FF5872] transition-colors font-medium">Home</a>
            <a href="#features" className="text-[#555555] hover:text-[#FF5872] transition-colors font-medium">Features</a>
            <a href="#pricing" className="text-[#555555] hover:text-[#FF5872] transition-colors font-medium">Pricing</a>
            <a href="#testimonials" className="text-[#555555] hover:text-[#FF5872] transition-colors font-medium">Testimonials</a>
            <a href="#contact" className="text-[#555555] hover:text-[#FF5872] transition-colors font-medium">Contact</a>
          </div>
          
          <div className="hidden md:flex items-center space-x-4">
            <Button 
              variant="ghost" 
              className="text-[#555555] hover:text-[#FF5872] hover:bg-transparent"
              onClick={() => router.push("/login")}
            >
              Login
            </Button>
            <Button 
              className="bg-[#FF5872] hover:bg-[#e54766] text-white rounded-lg shadow-lg shadow-[#FF5872]/20 hover:shadow-xl hover:shadow-[#FF5872]/30 transition-all duration-300"
              onClick={() => router.push("/register")}
            >
              Get Started
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </div>
          
          <button className="md:hidden text-[#111111]" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
            {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>
      
      {mobileMenuOpen && (
        <div className="md:hidden bg-white border-t border-[#E5E5E5]">
          <div className="px-4 py-6 space-y-4">
            <a href="#home" className="block text-[#555555] hover:text-[#FF5872] font-medium">Home</a>
            <a href="#features" className="block text-[#555555] hover:text-[#FF5872] font-medium">Features</a>
            <a href="#pricing" className="block text-[#555555] hover:text-[#FF5872] font-medium">Pricing</a>
            <a href="#testimonials" className="block text-[#555555] hover:text-[#FF5872] font-medium">Testimonials</a>
            <a href="#contact" className="block text-[#555555] hover:text-[#FF5872] font-medium">Contact</a>
            <Button 
              className="w-full bg-[#FF5872] hover:bg-[#e54766] text-white rounded-lg"
              onClick={() => router.push("/register")}
            >
              Get Started
            </Button>
          </div>
        </div>
      )}
    </nav>
  );
}


// Hero Section with GSAP ScrollTrigger
function HeroSection() {
  const router = useRouter();
  const heroRef = useRef(null);
  const headingRef = useRef(null);
  const subheadingRef = useRef(null);
  const ctaRef = useRef(null);
  const imageRef = useRef(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      // Hero animations
      gsap.from(headingRef.current, {
        opacity: 0,
        y: 50,
        duration: 1,
        ease: "power3.out",
      });

      gsap.from(subheadingRef.current, {
        opacity: 0,
        y: 30,
        duration: 1,
        delay: 0.2,
        ease: "power3.out",
      });

      gsap.from(ctaRef.current, {
        opacity: 0,
        y: 30,
        duration: 1,
        delay: 0.4,
        ease: "power3.out",
      });

      gsap.from(imageRef.current, {
        opacity: 0,
        scale: 0.95,
        duration: 1.2,
        delay: 0.6,
        ease: "power3.out",
      });
    }, heroRef);

    return () => ctx.revert();
  }, []);

  return (
    <section ref={heroRef} id="home" className="pt-32 pb-20 px-4 sm:px-6 lg:px-8 bg-white">
      <div className="max-w-7xl mx-auto">
        <div className="text-center max-w-4xl mx-auto">
          <div className="inline-flex items-center space-x-2 bg-[#F4F5F7] px-4 py-2 rounded-full mb-8">
            <Sparkles className="h-4 w-4 text-[#FF5872]" />
            <span className="text-sm font-semibold text-[#555555]">Trusted by 10,000+ businesses worldwide</span>
          </div>
          
          <h1 ref={headingRef} className="text-6xl md:text-7xl lg:text-8xl font-bold text-[#111111] mb-6 leading-tight">
            Build Your Dream
            <br />
            <span className="text-[#FF5872]">eCommerce Store</span>
          </h1>
          
          <p ref={subheadingRef} className="text-xl md:text-2xl text-[#555555] mb-12 leading-relaxed font-medium max-w-3xl mx-auto">
            Launch your online store in minutes with AI-powered features, beautiful themes, 
            and enterprise-grade security. No coding required.
          </p>
          
          <div ref={ctaRef} className="flex flex-col sm:flex-row gap-4 justify-center mb-16">
            <Button 
              size="lg" 
              className="text-lg px-10 py-7 bg-[#FF5872] hover:bg-[#e54766] text-white rounded-lg shadow-lg shadow-[#FF5872]/30 hover:shadow-xl hover:shadow-[#FF5872]/40 transition-all duration-300 font-semibold"
              onClick={() => router.push("/register")}
            >
              Start Free Trial
              <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
            <Button size="lg" variant="outline" className="text-lg px-10 py-7 border-2 border-[#E5E5E5] hover:border-[#FF5872] text-[#111111] hover:text-[#FF5872] rounded-lg transition-all duration-300 font-semibold">
              Learn More
            </Button>
          </div>
          
          <div ref={imageRef} className="relative">
            <div className="bg-white rounded-2xl shadow-2xl shadow-black/10 p-4 border border-[#E5E5E5]">
              <div className="aspect-video bg-[#F4F5F7] rounded-xl flex items-center justify-center overflow-hidden">
                <Store className="h-32 w-32 text-[#D9D9D9]" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}


// Bento Grid Section with ScrollTrigger
function BentoGridSection() {
  const sectionRef = useRef(null);
  const cardsRef = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const ctx = gsap.context(() => {
      cardsRef.current.forEach((card, index) => {
        if (card) {
          gsap.from(card, {
            scrollTrigger: {
              trigger: card,
              start: "top 80%",
              end: "bottom 20%",
              toggleActions: "play none none reverse",
            },
            opacity: 0,
            y: 50,
            duration: 0.8,
            delay: index * 0.1,
            ease: "power3.out",
          });
        }
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  const bentoItems = [
    {
      title: "AI-Powered Tools",
      description: "Generate product descriptions, optimize SEO, and get intelligent recommendations",
      icon: Sparkles,
      size: "large",
    },
    {
      title: "Lightning Fast",
      description: "Built on Next.js 15 for optimal performance",
      icon: Zap,
      size: "small",
    },
    {
      title: "Secure Payments",
      description: "Accept payments globally with enterprise security",
      icon: Shield,
      size: "small",
    },
    {
      title: "Advanced Analytics",
      description: "Real-time insights into your business performance",
      icon: BarChart3,
      size: "large",
    },
    {
      title: "Beautiful Themes",
      description: "Professionally designed, fully customizable",
      icon: Palette,
      size: "small",
    },
    {
      title: "Global Reach",
      description: "Sell to customers in 150+ countries",
      icon: Globe,
      size: "small",
    },
  ];

  return (
    <section ref={sectionRef} className="py-20 px-4 sm:px-6 lg:px-8 bg-[#F4F5F7]">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-16">
          <h2 className="text-5xl md:text-6xl font-bold text-[#111111] mb-6">
            Everything You Need
          </h2>
          <p className="text-xl text-[#555555] max-w-2xl mx-auto font-medium">
            Powerful features designed to help you succeed
          </p>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {bentoItems.map((item, index) => (
            <div
              key={index}
              ref={(el) => {
                cardsRef.current[index] = el;
              }}
              className={`${
                item.size === "large" ? "md:col-span-2 md:row-span-2" : "md:col-span-2"
              }`}
            >
              <Card className={`h-full p-8 bg-white rounded-2xl border border-[#E5E5E5] shadow-sm hover:shadow-lg transition-all duration-300 group cursor-pointer hover:-translate-y-1 ${
                item.size === "large" ? "min-h-[400px]" : "min-h-[200px]"
              }`}>
                <div className="w-16 h-16 bg-[#FF5872] rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300">
                  <item.icon className="h-8 w-8 text-white" />
                </div>
                <h3 className="text-2xl font-bold text-[#111111] mb-3">{item.title}</h3>
                <p className="text-[#555555] font-medium leading-relaxed">{item.description}</p>
              </Card>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}


// Features Section with ScrollTrigger
function FeaturesSection() {
  const sectionRef = useRef(null);
  const imageRef = useRef(null);
  const contentRef = useRef(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from(imageRef.current, {
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top 70%",
          end: "bottom 20%",
          toggleActions: "play none none reverse",
        },
        opacity: 0,
        x: -50,
        duration: 1,
        ease: "power3.out",
      });

      gsap.from(contentRef.current, {
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top 70%",
          end: "bottom 20%",
          toggleActions: "play none none reverse",
        },
        opacity: 0,
        x: 50,
        duration: 1,
        ease: "power3.out",
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section ref={sectionRef} id="features" className="py-20 px-4 sm:px-6 lg:px-8 bg-white">
      <div className="max-w-7xl mx-auto">
        <div className="grid md:grid-cols-2 gap-16 items-center">
          <div ref={imageRef}>
            <div className="bg-white rounded-2xl shadow-xl shadow-black/10 p-8 border border-[#E5E5E5]">
              <div className="aspect-square bg-[#F4F5F7] rounded-xl flex items-center justify-center">
                <Store className="h-32 w-32 text-[#D9D9D9]" />
              </div>
            </div>
          </div>
          
          <div ref={contentRef}>
            <h2 className="text-4xl md:text-5xl font-bold text-[#111111] mb-6">
              Built for Modern Commerce
            </h2>
            <p className="text-xl text-[#555555] mb-8 font-medium leading-relaxed">
              Everything you need to create, manage, and grow your online business
            </p>
            
            <div className="space-y-6">
              {[
                "Multi-tenant architecture for complete data isolation",
                "AI-powered product descriptions and SEO optimization",
                "Accept payments via Stripe, Khalti, eSewa, and COD",
                "Real-time analytics and business insights",
                "Beautiful, customizable themes",
                "Enterprise-grade security and 99.9% uptime",
              ].map((feature, index) => (
                <div key={index} className="flex items-start space-x-4">
                  <div className="flex-shrink-0 w-6 h-6 bg-[#FF5872] rounded-full flex items-center justify-center">
                    <Check className="h-4 w-4 text-white" />
                  </div>
                  <p className="text-[#555555] font-medium">{feature}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}


// Product Highlight Section with ScrollTrigger
function ProductHighlightSection() {
  const sectionRef = useRef(null);
  const cardsRef = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const ctx = gsap.context(() => {
      cardsRef.current.forEach((card, index) => {
        if (card) {
          gsap.from(card, {
            scrollTrigger: {
              trigger: card,
              start: "top 80%",
              toggleActions: "play none none reverse",
            },
            opacity: 0,
            y: 50,
            duration: 0.8,
            delay: index * 0.15,
            ease: "power3.out",
          });
        }
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  const highlights = [
    {
      icon: Rocket,
      title: "Launch in Minutes",
      description: "Get your store online in less than 10 minutes",
    },
    {
      icon: Target,
      title: "Conversion Optimized",
      description: "Built-in tools to maximize your sales",
    },
    {
      icon: Award,
      title: "Award Winning",
      description: "Recognized by industry leaders",
    },
    {
      icon: Heart,
      title: "Customer First",
      description: "24/7 support when you need it",
    },
  ];

  return (
    <section ref={sectionRef} className="py-20 px-4 sm:px-6 lg:px-8 bg-[#F4F5F7]">
      <div className="max-w-7xl mx-auto">
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
          {highlights.map((item, index) => (
            <div
              key={index}
              ref={(el) => {
                cardsRef.current[index] = el;
              }}
            >
              <Card className="p-8 bg-white rounded-2xl border border-[#E5E5E5] shadow-sm hover:shadow-lg transition-all duration-300 hover:-translate-y-2 group cursor-pointer">
                <div className="w-14 h-14 bg-[#FF5872] rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300">
                  <item.icon className="h-7 w-7 text-white" />
                </div>
                <h3 className="text-xl font-bold text-[#111111] mb-3">{item.title}</h3>
                <p className="text-[#555555] font-medium">{item.description}</p>
              </Card>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}


// Testimonials Section with ScrollTrigger
function TestimonialsSection() {
  const sectionRef = useRef(null);
  const cardsRef = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const ctx = gsap.context(() => {
      cardsRef.current.forEach((card, index) => {
        if (card) {
          gsap.from(card, {
            scrollTrigger: {
              trigger: card,
              start: "top 80%",
              toggleActions: "play none none reverse",
            },
            opacity: 0,
            y: 50,
            duration: 0.8,
            delay: index * 0.15,
            ease: "power3.out",
          });
        }
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  const testimonials = [
    {
      name: "Sarah Johnson",
      role: "Founder, StyleHub",
      avatar: "SJ",
      rating: 5,
      quote: "ShopifySaaS transformed our business. We went from idea to launch in just 3 days!",
    },
    {
      name: "Michael Chen",
      role: "CEO, TechStore",
      avatar: "MC",
      rating: 5,
      quote: "The AI features saved us countless hours. Best eCommerce platform we've used.",
    },
    {
      name: "Emily Rodriguez",
      role: "Owner, Artisan Goods",
      avatar: "ER",
      rating: 5,
      quote: "Beautiful themes and amazing support. Our sales increased by 300% in 2 months!",
    },
  ];

  return (
    <section ref={sectionRef} id="testimonials" className="py-20 px-4 sm:px-6 lg:px-8 bg-white">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-16">
          <h2 className="text-5xl md:text-6xl font-bold text-[#111111] mb-6">
            Loved by Thousands
          </h2>
          <p className="text-xl text-[#555555] max-w-2xl mx-auto font-medium">
            See what our customers have to say
          </p>
        </div>
        
        <div className="grid md:grid-cols-3 gap-8">
          {testimonials.map((testimonial, index) => (
            <div
              key={index}
              ref={(el) => {
                cardsRef.current[index] = el;
              }}
            >
              <Card className="p-8 bg-white rounded-2xl border border-[#E5E5E5] shadow-sm hover:shadow-lg transition-all duration-300 hover:-translate-y-1">
                <div className="flex items-center space-x-1 mb-4">
                  {[...Array(testimonial.rating)].map((_, i) => (
                    <Star key={i} className="h-5 w-5 fill-[#FF5872] text-[#FF5872]" />
                  ))}
                </div>
                <p className="text-[#555555] font-medium mb-6 leading-relaxed">"{testimonial.quote}"</p>
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-[#FF5872] rounded-full flex items-center justify-center">
                    <span className="text-white font-bold">{testimonial.avatar}</span>
                  </div>
                  <div>
                    <p className="font-bold text-[#111111]">{testimonial.name}</p>
                    <p className="text-sm text-[#555555]">{testimonial.role}</p>
                  </div>
                </div>
              </Card>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}


// Pricing Section with ScrollTrigger
function PricingSection() {
  const router = useRouter();
  const sectionRef = useRef(null);
  const cardsRef = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const ctx = gsap.context(() => {
      cardsRef.current.forEach((card, index) => {
        if (card) {
          gsap.from(card, {
            scrollTrigger: {
              trigger: card,
              start: "top 80%",
              toggleActions: "play none none reverse",
            },
            opacity: 0,
            y: 50,
            duration: 0.8,
            delay: index * 0.15,
            ease: "power3.out",
          });
        }
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  const plans = [
    {
      name: "Starter",
      price: "$0",
      description: "Perfect for testing",
      features: [
        "10 Products",
        "50 Orders/month",
        "100MB Storage",
        "Basic Analytics",
        "Email Support",
      ],
      cta: "Start Free",
      popular: false,
      action: () => router.push("/register"),
    },
    {
      name: "Professional",
      price: "$29",
      description: "For growing businesses",
      features: [
        "100 Products",
        "500 Orders/month",
        "1GB Storage",
        "Advanced Analytics",
        "AI Features",
        "Priority Support",
      ],
      cta: "Start Trial",
      popular: true,
      action: () => router.push("/register"),
    },
    {
      name: "Enterprise",
      price: "$99",
      description: "For established brands",
      features: [
        "Unlimited Products",
        "Unlimited Orders",
        "10GB Storage",
        "Advanced Analytics",
        "AI Features",
        "Custom Domain",
        "24/7 Support",
      ],
      cta: "Contact Sales",
      popular: false,
      action: () => router.push("/register"),
    },
  ];

  return (
    <section ref={sectionRef} id="pricing" className="py-20 px-4 sm:px-6 lg:px-8 bg-[#F4F5F7]">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-16">
          <h2 className="text-5xl md:text-6xl font-bold text-[#111111] mb-6">
            Simple, Transparent Pricing
          </h2>
          <p className="text-xl text-[#555555] max-w-2xl mx-auto font-medium">
            Choose the perfect plan for your business
          </p>
        </div>
        
        <div className="grid md:grid-cols-3 gap-8">
          {plans.map((plan, index) => (
            <div
              key={index}
              ref={(el) => {
                cardsRef.current[index] = el;
              }}
            >
              <Card className={`p-8 bg-white rounded-2xl border shadow-sm hover:shadow-lg transition-all duration-300 relative ${
                plan.popular ? "border-[#FF5872] scale-105 shadow-lg shadow-[#FF5872]/10" : "border-[#E5E5E5] hover:-translate-y-1"
              }`}>
                {plan.popular && (
                  <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-[#FF5872] text-white px-6 py-1.5 rounded-full text-sm font-bold shadow-lg">
                    Most Popular
                  </div>
                )}
                <div className="text-center mb-8">
                  <h3 className="text-2xl font-bold text-[#111111] mb-2">{plan.name}</h3>
                  <div className="text-5xl font-bold text-[#111111] mb-2">
                    {plan.price}
                    <span className="text-lg text-[#555555] font-normal">/month</span>
                  </div>
                  <p className="text-[#555555] font-medium">{plan.description}</p>
                </div>
                
                <ul className="space-y-4 mb-8">
                  {plan.features.map((feature, i) => (
                    <li key={i} className="flex items-center">
                      <CheckCircle2 className="h-5 w-5 text-[#FF5872] mr-3 flex-shrink-0" />
                      <span className="text-[#555555] font-medium">{feature}</span>
                    </li>
                  ))}
                </ul>
                
                <Button
                  className={`w-full rounded-lg py-6 font-semibold transition-all duration-300 ${
                    plan.popular
                      ? "bg-[#FF5872] hover:bg-[#e54766] text-white shadow-lg shadow-[#FF5872]/30"
                      : "bg-[#F4F5F7] hover:bg-[#E5E5E5] text-[#111111]"
                  }`}
                  onClick={plan.action}
                >
                  {plan.cta}
                </Button>
              </Card>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}


// CTA Section with ScrollTrigger
function CTASection() {
  const router = useRouter();
  const sectionRef = useRef(null);
  const contentRef = useRef(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from(contentRef.current, {
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top 70%",
          toggleActions: "play none none reverse",
        },
        opacity: 0,
        y: 50,
        duration: 1,
        ease: "power3.out",
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section ref={sectionRef} className="py-20 px-4 sm:px-6 lg:px-8 bg-white">
      <div ref={contentRef} className="max-w-4xl mx-auto">
        <div className="relative overflow-hidden bg-[#FF5872] rounded-2xl p-12 md:p-16 text-center shadow-2xl shadow-[#FF5872]/30">
          <div className="relative">
            <h2 className="text-4xl md:text-5xl font-bold text-white mb-6">
              Ready to Start Your Journey?
            </h2>
            <p className="text-xl text-white/90 mb-10 font-medium">
              Join thousands of entrepreneurs building successful online stores
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button 
                size="lg" 
                className="text-lg px-10 py-7 bg-white hover:bg-gray-100 text-[#FF5872] rounded-lg shadow-lg font-semibold"
                onClick={() => router.push("/register")}
              >
                Start Free Trial
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="text-lg px-10 py-7 border-2 border-white/30 text-white hover:bg-white/10 rounded-lg font-semibold"
              >
                <Users className="mr-2 h-5 w-5" />
                Talk to Sales
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// Footer
function Footer() {
  return (
    <footer id="contact" className="bg-[#111111] text-white py-16 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <div className="grid md:grid-cols-4 gap-12 mb-12">
          <div>
            <div className="flex items-center space-x-3 mb-4">
              <div className="w-10 h-10 bg-[#FF5872] rounded-lg flex items-center justify-center">
                <Store className="h-6 w-6 text-white" />
              </div>
              <span className="text-xl font-bold">ShopifySaaS</span>
            </div>
            <p className="text-gray-400 font-medium">
              Build your dream eCommerce store with enterprise-grade features
            </p>
          </div>
          
          <div>
            <h3 className="font-bold mb-4 text-white">Product</h3>
            <ul className="space-y-3 text-gray-400">
              <li><a href="#" className="hover:text-[#FF5872] transition-colors">Features</a></li>
              <li><a href="#" className="hover:text-[#FF5872] transition-colors">Pricing</a></li>
              <li><a href="#" className="hover:text-[#FF5872] transition-colors">Security</a></li>
              <li><a href="#" className="hover:text-[#FF5872] transition-colors">Roadmap</a></li>
            </ul>
          </div>
          
          <div>
            <h3 className="font-bold mb-4 text-white">Company</h3>
            <ul className="space-y-3 text-gray-400">
              <li><a href="#" className="hover:text-[#FF5872] transition-colors">About</a></li>
              <li><a href="#" className="hover:text-[#FF5872] transition-colors">Blog</a></li>
              <li><a href="#" className="hover:text-[#FF5872] transition-colors">Careers</a></li>
              <li><a href="#" className="hover:text-[#FF5872] transition-colors">Press</a></li>
            </ul>
          </div>
          
          <div>
            <h3 className="font-bold mb-4 text-white">Resources</h3>
            <ul className="space-y-3 text-gray-400">
              <li><a href="#" className="hover:text-[#FF5872] transition-colors">Help Center</a></li>
              <li><a href="#" className="hover:text-[#FF5872] transition-colors">Contact</a></li>
              <li><a href="#" className="hover:text-[#FF5872] transition-colors">Status</a></li>
              <li><a href="#" className="hover:text-[#FF5872] transition-colors">API Docs</a></li>
            </ul>
          </div>
        </div>
        
        <div className="border-t border-gray-800 pt-8 text-center text-gray-400">
          <p>&copy; 2024 ShopifySaaS. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}
