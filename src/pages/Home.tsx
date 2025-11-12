import { Link } from 'react-router';
import { MessageCircle, Users, Shield, Zap, ArrowRight, CheckCircle, Star, TrendingUp, Globe, Lock, Sparkles } from 'lucide-react';
import { Button } from '../components/ui/button';
import { useAppSelector } from '../hooks/useRedux';

const Home = () => {
  const { isAuthenticated } = useAppSelector((state) => state.auth);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-purple-50">
      {/* Hero Section */}
      <section className="relative overflow-hidden">
        {/* Animated background elements */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute -top-40 -right-40 w-80 h-80 bg-purple-300 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob"></div>
          <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-blue-300 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob animation-delay-2000"></div>
          <div className="absolute top-40 left-40 w-80 h-80 bg-pink-300 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob animation-delay-4000"></div>
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 md:py-32">
          <div className="text-center">
            {/* Badge */}
            <div className="inline-flex items-center space-x-2 bg-white/80 backdrop-blur-sm rounded-full px-4 py-2 mb-8 shadow-lg border border-purple-100">
              <Sparkles className="h-4 w-4 text-purple-600" />
              <span className="text-sm font-medium bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent">
                Welcome to the Future of Messaging
              </span>
            </div>

            {/* Main Heading */}
            <h1 className="text-4xl sm:text-5xl md:text-7xl font-extrabold mb-6 leading-tight">
              <span className="bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 bg-clip-text text-transparent animate-gradient">
                Connect with Anyone,
              </span>
              <br />
              <span className="text-gray-900">Anywhere in the World</span>
            </h1>

            <p className="text-lg sm:text-xl md:text-2xl mb-10 text-gray-600 max-w-3xl mx-auto leading-relaxed">
              Experience lightning-fast, secure real-time messaging with advanced features designed for modern communication.
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row justify-center items-center gap-4 mb-12">
              {isAuthenticated ? (
                <Link to="/chat">
                  <Button size="lg" className="group bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white shadow-2xl hover:shadow-purple-500/50 transition-all duration-300 transform hover:scale-105 text-base sm:text-lg px-6 sm:px-10 py-6 sm:py-7 rounded-full w-full sm:w-auto">
                    Open Chat
                    <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
                  </Button>
                </Link>
              ) : (
                <>
                  <Link to="/register" className="w-full sm:w-auto">
                    <Button size="lg" className="group bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white shadow-2xl hover:shadow-purple-500/50 transition-all duration-300 transform hover:scale-105 text-base sm:text-lg px-6 sm:px-10 py-6 sm:py-7 rounded-full w-full">
                      Get Started Free
                      <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
                    </Button>
                  </Link>
                  <Link to="/login" className="w-full sm:w-auto">
                    <Button size="lg" variant="outline" className="bg-white/80 backdrop-blur-sm hover:bg-white border-2 border-gray-300 hover:border-purple-400 text-gray-900 shadow-lg hover:shadow-xl transition-all duration-300 text-base sm:text-lg px-6 sm:px-10 py-6 sm:py-7 rounded-full w-full">
                      Sign In
                    </Button>
                  </Link>
                </>
              )}
            </div>

            {/* Social Proof */}
            <div className="flex flex-col sm:flex-row items-center justify-center space-y-4 sm:space-y-0 sm:space-x-8 text-sm text-gray-600">
              <div className="flex items-center space-x-2">
                <div className="flex -space-x-2">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 border-2 border-white"></div>
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-400 to-purple-600 border-2 border-white"></div>
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-pink-400 to-pink-600 border-2 border-white"></div>
                </div>
                <span className="font-medium">10,000+ Active Users</span>
              </div>
              <div className="flex items-center space-x-1">
                <Star className="h-5 w-5 text-yellow-400 fill-yellow-400" />
                <Star className="h-5 w-5 text-yellow-400 fill-yellow-400" />
                <Star className="h-5 w-5 text-yellow-400 fill-yellow-400" />
                <Star className="h-5 w-5 text-yellow-400 fill-yellow-400" />
                <Star className="h-5 w-5 text-yellow-400 fill-yellow-400" />
                <span className="ml-2 font-medium">5.0 Rating</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-16 sm:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12 sm:mb-20">
            <div className="inline-flex items-center space-x-2 bg-purple-100 rounded-full px-4 py-2 mb-4">
              <Sparkles className="h-4 w-4 text-purple-600" />
              <span className="text-sm font-semibold text-purple-600">Features</span>
            </div>
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-gray-900 mb-4">
              Everything You Need
            </h2>
            <p className="text-lg sm:text-xl text-gray-600 max-w-2xl mx-auto">
              Powerful features designed to enhance your messaging experience
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
            {/* Feature 1 */}
            <div className="group relative bg-gradient-to-br from-blue-50 to-blue-100 p-6 sm:p-8 rounded-2xl hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-2 border border-blue-200">
              <div className="absolute top-0 right-0 w-20 h-20 bg-blue-200 rounded-full filter blur-2xl opacity-50 group-hover:opacity-70 transition-opacity"></div>
              <div className="relative">
                <div className="bg-gradient-to-br from-blue-500 to-blue-700 w-14 h-14 sm:w-16 sm:h-16 rounded-2xl flex items-center justify-center mb-4 sm:mb-6 shadow-lg transform group-hover:scale-110 transition-transform">
                  <MessageCircle className="h-7 w-7 sm:h-8 sm:w-8 text-white" />
                </div>
                <h3 className="text-lg sm:text-xl font-bold mb-2 sm:mb-3 text-gray-900">Real-time Messaging</h3>
                <p className="text-sm sm:text-base text-gray-600 leading-relaxed">
                  Instant message delivery with read receipts, typing indicators, and online status
                </p>
              </div>
            </div>

            {/* Feature 2 */}
            <div className="group relative bg-gradient-to-br from-green-50 to-green-100 p-6 sm:p-8 rounded-2xl hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-2 border border-green-200">
              <div className="absolute top-0 right-0 w-20 h-20 bg-green-200 rounded-full filter blur-2xl opacity-50 group-hover:opacity-70 transition-opacity"></div>
              <div className="relative">
                <div className="bg-gradient-to-br from-green-500 to-green-700 w-14 h-14 sm:w-16 sm:h-16 rounded-2xl flex items-center justify-center mb-4 sm:mb-6 shadow-lg transform group-hover:scale-110 transition-transform">
                  <Users className="h-7 w-7 sm:h-8 sm:w-8 text-white" />
                </div>
                <h3 className="text-lg sm:text-xl font-bold mb-2 sm:mb-3 text-gray-900">Friend Management</h3>
                <p className="text-sm sm:text-base text-gray-600 leading-relaxed">
                  Send requests, manage contacts, and build your network with ease
                </p>
              </div>
            </div>

            {/* Feature 3 */}
            <div className="group relative bg-gradient-to-br from-purple-50 to-purple-100 p-6 sm:p-8 rounded-2xl hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-2 border border-purple-200">
              <div className="absolute top-0 right-0 w-20 h-20 bg-purple-200 rounded-full filter blur-2xl opacity-50 group-hover:opacity-70 transition-opacity"></div>
              <div className="relative">
                <div className="bg-gradient-to-br from-purple-500 to-purple-700 w-14 h-14 sm:w-16 sm:h-16 rounded-2xl flex items-center justify-center mb-4 sm:mb-6 shadow-lg transform group-hover:scale-110 transition-transform">
                  <Shield className="h-7 w-7 sm:h-8 sm:w-8 text-white" />
                </div>
                <h3 className="text-lg sm:text-xl font-bold mb-2 sm:mb-3 text-gray-900">Secure & Private</h3>
                <p className="text-sm sm:text-base text-gray-600 leading-relaxed">
                  End-to-end security ensures your conversations stay private and protected
                </p>
              </div>
            </div>

            {/* Feature 4 */}
            <div className="group relative bg-gradient-to-br from-orange-50 to-orange-100 p-6 sm:p-8 rounded-2xl hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-2 border border-orange-200">
              <div className="absolute top-0 right-0 w-20 h-20 bg-orange-200 rounded-full filter blur-2xl opacity-50 group-hover:opacity-70 transition-opacity"></div>
              <div className="relative">
                <div className="bg-gradient-to-br from-orange-500 to-orange-700 w-14 h-14 sm:w-16 sm:h-16 rounded-2xl flex items-center justify-center mb-4 sm:mb-6 shadow-lg transform group-hover:scale-110 transition-transform">
                  <Zap className="h-7 w-7 sm:h-8 sm:w-8 text-white" />
                </div>
                <h3 className="text-lg sm:text-xl font-bold mb-2 sm:mb-3 text-gray-900">Lightning Fast</h3>
                <p className="text-sm sm:text-base text-gray-600 leading-relaxed">
                  Optimized for speed with minimal latency and instant updates
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-16 sm:py-20 bg-gradient-to-br from-blue-600 via-purple-600 to-pink-600">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
            <div className="text-center">
              <div className="flex justify-center mb-3">
                <TrendingUp className="h-8 w-8 sm:h-10 sm:w-10 text-white" />
              </div>
              <div className="text-3xl sm:text-4xl md:text-5xl font-bold text-white mb-2">10K+</div>
              <div className="text-sm sm:text-base text-blue-100">Active Users</div>
            </div>
            <div className="text-center">
              <div className="flex justify-center mb-3">
                <MessageCircle className="h-8 w-8 sm:h-10 sm:w-10 text-white" />
              </div>
              <div className="text-3xl sm:text-4xl md:text-5xl font-bold text-white mb-2">1M+</div>
              <div className="text-sm sm:text-base text-blue-100">Messages Sent</div>
            </div>
            <div className="text-center">
              <div className="flex justify-center mb-3">
                <Globe className="h-8 w-8 sm:h-10 sm:w-10 text-white" />
              </div>
              <div className="text-3xl sm:text-4xl md:text-5xl font-bold text-white mb-2">50+</div>
              <div className="text-sm sm:text-base text-blue-100">Countries</div>
            </div>
            <div className="text-center">
              <div className="flex justify-center mb-3">
                <Lock className="h-8 w-8 sm:h-10 sm:w-10 text-white" />
              </div>
              <div className="text-3xl sm:text-4xl md:text-5xl font-bold text-white mb-2">100%</div>
              <div className="text-sm sm:text-base text-blue-100">Secure</div>
            </div>
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="py-16 sm:py-24 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 sm:gap-12 items-center">
            <div className="space-y-6 sm:space-y-8">
              <div>
                <div className="inline-flex items-center space-x-2 bg-blue-100 rounded-full px-4 py-2 mb-4">
                  <CheckCircle className="h-4 w-4 text-blue-600" />
                  <span className="text-sm font-semibold text-blue-600">Why Choose Us</span>
                </div>
                <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-gray-900 mb-4">
                  The Smart Way to Stay Connected
                </h2>
                <p className="text-base sm:text-lg text-gray-600">
                  Join thousands of users who trust ChatApp for their daily communications
                </p>
              </div>

              <div className="space-y-4 sm:space-y-6">
                {[
                  { icon: CheckCircle, title: "Instant Notifications", desc: "Never miss a message with real-time push notifications" },
                  { icon: CheckCircle, title: "Cross-Platform", desc: "Access your chats from any device, anywhere" },
                  { icon: CheckCircle, title: "File Sharing", desc: "Share images, videos, and documents seamlessly" },
                  { icon: CheckCircle, title: "User Friendly", desc: "Intuitive interface designed for everyone" }
                ].map((item, idx) => (
                  <div key={idx} className="flex items-start space-x-3 sm:space-x-4 group">
                    <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-full p-1.5 sm:p-2 mt-1 group-hover:scale-110 transition-transform">
                      <item.icon className="h-4 w-4 sm:h-5 sm:w-5 text-white" />
                    </div>
                    <div>
                      <h4 className="font-semibold text-base sm:text-lg text-gray-900 mb-1">{item.title}</h4>
                      <p className="text-sm sm:text-base text-gray-600">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-br from-blue-400 to-purple-400 rounded-3xl transform rotate-3"></div>
              <div className="relative bg-white rounded-3xl shadow-2xl p-6 sm:p-8 transform -rotate-1 hover:rotate-0 transition-transform duration-300">
                <div className="space-y-4">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="flex items-start space-x-3 sm:space-x-4 p-3 sm:p-4 bg-gray-50 rounded-xl">
                      <div className={`w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-gradient-to-br ${i === 1 ? 'from-blue-500 to-blue-600' : i === 2 ? 'from-purple-500 to-purple-600' : 'from-pink-500 to-pink-600'} flex items-center justify-center text-white font-bold shadow-lg`}>
                        {String.fromCharCode(64 + i)}
                      </div>
                      <div className="flex-1">
                        <div className="h-3 sm:h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                        <div className="h-2 sm:h-3 bg-gray-100 rounded w-full"></div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="relative py-16 sm:py-24 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-600 via-purple-600 to-pink-600"></div>
        <div className="absolute inset-0 bg-black opacity-10"></div>
        <div className="absolute inset-0">
          <div className="absolute top-0 left-1/4 w-64 sm:w-96 h-64 sm:h-96 bg-white rounded-full filter blur-3xl opacity-10"></div>
          <div className="absolute bottom-0 right-1/4 w-64 sm:w-96 h-64 sm:h-96 bg-white rounded-full filter blur-3xl opacity-10"></div>
        </div>
        
        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center space-x-2 bg-white/20 backdrop-blur-sm rounded-full px-4 py-2 mb-6">
            <Sparkles className="h-4 w-4 text-white" />
            <span className="text-sm font-medium text-white">Start Today</span>
          </div>
          
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold mb-4 sm:mb-6 text-white">
            Ready to Transform Your Communication?
          </h2>
          <p className="text-lg sm:text-xl md:text-2xl mb-8 sm:mb-10 text-white/90 max-w-2xl mx-auto">
            Join thousands of users already chatting on ChatApp. Free forever, no credit card required.
          </p>
          
          {!isAuthenticated && (
            <div className="flex flex-col sm:flex-row justify-center gap-4">
              <Link to="/register" className="w-full sm:w-auto">
                <Button size="lg" className="group bg-white text-purple-600 hover:bg-gray-100 shadow-2xl hover:shadow-white/50 transition-all duration-300 transform hover:scale-105 text-base sm:text-lg px-8 sm:px-12 py-6 sm:py-7 rounded-full w-full">
                  Create Free Account
                  <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
                </Button>
              </Link>
              <Link to="/login" className="w-full sm:w-auto">
                <Button size="lg" variant="outline" className="border-2 border-white text-black hover:bg-white/10 backdrop-blur-sm transition-all duration-300 text-base sm:text-lg px-8 sm:px-12 py-6 sm:py-7 rounded-full w-full">
                  Sign In
                </Button>
              </Link>
            </div>
          )}
          
          <p className="mt-6 sm:mt-8 text-sm text-white/80">
            ✨ No credit card required • 🔒 100% Secure • 🚀 Get started in seconds
          </p>
        </div>
      </section>
    </div>
  );
}
export default Home
